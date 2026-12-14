"use client";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminTableState } from "@/components/admin/admin-table-state";
import {
  B2bProfileSheet,
  B2bProfileStatusBadge,
  B2bReasonDialog,
  B2bSectionNav,
  DECISION_ICONS,
  decisionLabelKey,
  MEETING_STATUS_CLASSES,
  profileDecisions,
  useB2bFormat,
  type B2bDecision,
} from "@/components/admin/b2b-details";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  B2B_MEETING_STATUSES,
  B2B_PARTNERSHIP_TYPES,
  type B2bProfile,
  type B2bProfileStatus,
} from "@/lib/b2b";
import { trpc } from "@/server/trpc/client";
import { EyeIcon, MoreHorizontalIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";

const PAGE_SIZE = 20;
type StatusFilter = "ALL" | B2bProfileStatus;
const QUEUE_TABS: StatusFilter[] = [
  "ALL",
  "PENDING",
  "PUBLISHED",
  "REJECTED",
  "SUSPENDED",
];

function Tile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | undefined;
  hint?: string;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <p className="text-2xl font-semibold tabular-nums">{value ?? "—"}</p>
        {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      </CardHeader>
    </Card>
  );
}

/** A breakdown of the meetings as labelled bars. */
function Breakdown({
  title,
  rows,
}: {
  title: string;
  rows: { key: string; label: React.ReactNode; value: number }[] | undefined;
}) {
  const max = Math.max(1, ...(rows ?? []).map((row) => row.value));
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {(rows ?? []).map((row) => (
          <div key={row.key} className="flex items-center gap-3 text-sm">
            <div className="w-44 shrink-0 truncate">{row.label}</div>
            <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </div>
            <span className="w-10 text-end tabular-nums">{row.value}</span>
          </div>
        ))}
        {!rows && <p className="text-muted-foreground text-sm">—</p>}
      </CardContent>
    </Card>
  );
}

/** Moderation of the cooperation profiles of the « Rencontres B2B ». */
export default function AdminB2bProfilesPage() {
  const t = useTranslations("adminB2b");
  const format = useB2bFormat();
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [asking, setAsking] = useState<{
    profile: B2bProfile;
    decision: "REJECTED" | "SUSPENDED";
  } | null>(null);
  const deferredSearch = useDeferredValue(search.trim());

  const stats = trpc.b2b.stats.useQuery();
  const profiles = trpc.b2b.adminProfiles.useQuery({
    page,
    limit: PAGE_SIZE,
    status: statusFilter === "ALL" ? undefined : statusFilter,
    search: deferredSearch || undefined,
  });
  const moderate = trpc.b2b.moderateProfile.useMutation();
  const selected =
    profiles.data?.items.find((item) => item.id === selectedId) ?? null;
  const s = stats.data;

  const apply = async (
    profile: B2bProfile,
    status: B2bDecision,
    reason?: string,
  ) => {
    try {
      await moderate.mutateAsync({ id: profile.id, status, reason });
      toast.success(t(`toasts.${status}`));
      setAsking(null);
      await Promise.all([
        utils.b2b.adminProfiles.invalidate(),
        utils.b2b.stats.invalidate(),
        utils.b2b.adminMeetings.invalidate(),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("failed"));
    }
  };
  const decide = (profile: B2bProfile, decision: B2bDecision) => {
    if (decision === "PUBLISHED") void apply(profile, decision);
    else setAsking({ profile, decision });
  };

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <AdminPageHeader
        title={t("title")}
        description={`${t("subtitle")}. ${t("profilesDescription")}`}
      />
      <B2bSectionNav />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Tile
          label={t("tiles.published")}
          value={s && format.number(s.profiles.PUBLISHED)}
          hint={
            s &&
            t("tiles.publishedHint", {
              total: Object.values(s.profiles).reduce((a, b) => a + b, 0),
            })
          }
        />
        <Tile
          label={t("tiles.pending")}
          value={s && format.number(s.profiles.PENDING)}
          hint={
            s &&
            t("tiles.pendingHint", {
              rejected: s.profiles.REJECTED,
              suspended: s.profiles.SUSPENDED,
            })
          }
        />
        <Tile
          label={t("tiles.upcoming")}
          value={s && format.number(s.upcomingConfirmed)}
          hint={s && t("tiles.upcomingHint", { count: s.meetings.REQUESTED })}
        />
        <Tile
          label={t("tiles.openSlots")}
          value={s && format.number(s.openSlots)}
          hint={t("tiles.openSlotsHint")}
        />
        <Tile
          label={t("tiles.rate")}
          value={
            s &&
            (s.confirmationRate === null
              ? "—"
              : t("tiles.rateValue", {
                  rate: format.number(s.confirmationRate, 1),
                }))
          }
          hint={
            s &&
            (s.confirmationRate === null
              ? t("tiles.noRate")
              : t("tiles.rateHint"))
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Breakdown
          title={t("byStatus")}
          rows={
            s &&
            B2B_MEETING_STATUSES.map((status) => ({
              key: status,
              label: (
                <Badge
                  variant="outline"
                  className={MEETING_STATUS_CLASSES[status]}
                >
                  {t(`meetingStatus.${status}`)}
                </Badge>
              ),
              value: s.meetings[status] ?? 0,
            }))
          }
        />
        <Breakdown
          title={t("byPartnership")}
          rows={
            s &&
            B2B_PARTNERSHIP_TYPES.map((type) => ({
              key: type,
              label: t(`partnership.${type}`),
              value: s.byPartnershipType[type] ?? 0,
            }))
          }
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {t("withCount", {
              label: t(`queue.${statusFilter}`),
              count: profiles.data?.total ?? 0,
            })}
          </CardTitle>
          <CardAction>
            <div className="relative">
              <SearchIcon className="text-muted-foreground absolute start-2.5 top-1/2 size-4 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t("search")}
                aria-label={t("search")}
                className="h-9 w-56 ps-8"
              />
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 overflow-x-auto">
          <div className="flex flex-wrap gap-2">
            {QUEUE_TABS.map((tab) => (
              <Button
                key={tab}
                size="sm"
                variant={statusFilter === tab ? "default" : "outline"}
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
              >
                {t(`queue.${tab}`)}
              </Button>
            ))}
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("columns.company")}</TableHead>
                <TableHead>{t("columns.member")}</TableHead>
                <TableHead>{t("columns.countrySector")}</TableHead>
                <TableHead>{t("columns.partnership")}</TableHead>
                <TableHead>{t("columns.status")}</TableHead>
                <TableHead className="text-end">
                  {t("columns.meetings")}
                </TableHead>
                <TableHead>{t("columns.dates")}</TableHead>
                <TableHead className="w-[1%] text-end">
                  {t("columns.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AdminTableState
                colSpan={8}
                isLoading={profiles.isLoading}
                error={profiles.error?.message}
                isEmpty={!profiles.data?.items.length}
                loadingLabel={t("loading")}
                emptyLabel={
                  statusFilter === "PENDING" ? t("emptyPending") : t("empty")
                }
              />
              {profiles.data?.items.map((profile) => {
                const decisions = profileDecisions(profile.status);
                return (
                  <TableRow
                    key={profile.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(profile.id)}
                  >
                    <TableCell>
                      <p className="max-w-52 truncate font-medium">
                        <bdi>{profile.companyName}</bdi>
                      </p>
                      <p className="text-muted-foreground max-w-52 truncate text-xs">
                        <bdi>{profile.representativeName}</bdi>
                      </p>
                      {profile.status !== "PUBLISHED" &&
                        profile.moderationReason && (
                          <p
                            className="mt-1 max-w-52 truncate text-xs text-red-700"
                            title={profile.moderationReason}
                          >
                            <bdi>{profile.moderationReason}</bdi>
                          </p>
                        )}
                    </TableCell>
                    <TableCell>
                      <p className="max-w-40 truncate">
                        <bdi>{profile.userName || "—"}</bdi>
                      </p>
                      {profile.userEmail && (
                        <p
                          className="text-muted-foreground max-w-40 truncate text-xs"
                          title={profile.userEmail}
                        >
                          <bdi>{profile.userEmail}</bdi>
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className="max-w-40 truncate">
                        {format.country(profile.countryCode)}
                        {profile.city && (
                          <span className="text-muted-foreground">
                            {" · "}
                            <bdi>{profile.city}</bdi>
                          </span>
                        )}
                      </p>
                      <p
                        className="text-muted-foreground max-w-40 truncate text-xs"
                        title={profile.sector}
                      >
                        <bdi>{profile.sector}</bdi>
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-48 flex-wrap gap-1">
                        {format.partnerships(profile).map((label) => (
                          <Badge
                            key={label}
                            variant="secondary"
                            className="max-w-full"
                          >
                            <span className="truncate">
                              <bdi>{label}</bdi>
                            </span>
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <B2bProfileStatusBadge status={profile.status} short />
                    </TableCell>
                    <TableCell className="text-end tabular-nums">
                      {format.number(profile.meetingsCount)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <p>
                        {t("createdOn", {
                          date: format.date(profile.createdAt) ?? "",
                        })}
                      </p>
                      {profile.updatedAt !== profile.createdAt && (
                        <p className="text-muted-foreground text-xs">
                          {t("updated", {
                            date: format.date(profile.updatedAt) ?? "",
                          })}
                        </p>
                      )}
                    </TableCell>
                    <TableCell
                      className="text-end"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={t("actionsFor", {
                                name: profile.companyName,
                              })}
                            />
                          }
                        >
                          <MoreHorizontalIcon />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => setSelectedId(profile.id)}
                          >
                            <EyeIcon /> {t("view")}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {decisions.map((decision) => {
                            const Icon = DECISION_ICONS[decision];
                            return (
                              <DropdownMenuItem
                                key={decision}
                                variant={
                                  decision === "PUBLISHED"
                                    ? "default"
                                    : "destructive"
                                }
                                disabled={moderate.isPending}
                                onClick={() => decide(profile, decision)}
                              >
                                <Icon />{" "}
                                {t(
                                  `actions.${decisionLabelKey(decision, profile.status)}`,
                                )}
                              </DropdownMenuItem>
                            );
                          })}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <AdminPagination
            page={page}
            totalPages={profiles.data?.totalPages ?? 1}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      {selected && !asking && (
        <B2bProfileSheet
          profile={selected}
          isPending={moderate.isPending}
          onClose={() => setSelectedId(null)}
          onDecide={(decision) => decide(selected, decision)}
        />
      )}
      {asking && (
        <B2bReasonDialog
          profile={asking.profile}
          decision={asking.decision}
          isPending={moderate.isPending}
          onClose={() => setAsking(null)}
          onConfirm={(reason) =>
            void apply(asking.profile, asking.decision, reason)
          }
        />
      )}
    </div>
  );
}
