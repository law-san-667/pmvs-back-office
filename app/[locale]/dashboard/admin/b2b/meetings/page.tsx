"use client";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminTableState } from "@/components/admin/admin-table-state";
import {
  B2bSectionNav,
  MEETING_STATUS_CLASSES,
  useB2bFormat,
} from "@/components/admin/b2b-details";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  B2B_MEETING_SCOPES,
  B2B_MEETING_STATUSES,
  type B2bMeeting,
  type B2bMeetingScope,
  type B2bMeetingStatus,
} from "@/lib/b2b";
import { trpc } from "@/server/trpc/client";
import { ArrowRightIcon, BanIcon, VideoIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

const PAGE_SIZE = 20;
type StatusFilter = "ALL" | B2bMeetingStatus;
const STATUS_TABS: StatusFilter[] = ["ALL", ...B2B_MEETING_STATUSES];

/** Requested or confirmed, and not over yet. */
const canCancel = (meeting: B2bMeeting) =>
  (meeting.status === "REQUESTED" || meeting.status === "CONFIRMED") &&
  new Date(meeting.endsAt).getTime() > Date.now();

function CancelMeetingDialog({
  meeting,
  isPending,
  onClose,
  onConfirm,
}: {
  meeting: B2bMeeting;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const t = useTranslations("adminB2b");
  const format = useB2bFormat();
  const [reason, setReason] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onConfirm(reason.trim());
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("meetings.cancelDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("meetings.cancelDialog.description", {
                requester: meeting.requester.companyName,
                invitee: meeting.invitee.companyName,
                date: `${format.dateTime(meeting.startsAt)} ${format.timeZone(meeting.startsAt)}`,
              })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="b2b-cancel-reason">
              {t("meetings.cancelDialog.reason")}
            </Label>
            <Textarea
              id="b2b-cancel-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder={t("meetings.cancelDialog.placeholder")}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              {t("meetings.cancelDialog.keep")}
            </Button>
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending
                ? t("actions.sending")
                : t("meetings.cancelDialog.confirm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Party({ party }: { party: B2bMeeting["requester"] }) {
  const format = useB2bFormat();
  return (
    <div className="min-w-0">
      <p className="max-w-44 truncate font-medium" title={party.companyName}>
        <bdi>{party.companyName}</bdi>
      </p>
      <p className="text-muted-foreground max-w-44 truncate text-xs">
        <bdi>{party.representativeName}</bdi> ·{" "}
        {format.country(party.countryCode)}
      </p>
    </div>
  );
}

/** Follow-up of the bilateral meetings of the « Rencontres B2B ». */
export default function AdminB2bMeetingsPage() {
  const t = useTranslations("adminB2b");
  const format = useB2bFormat();
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [scope, setScope] = useState<B2bMeetingScope>("all");
  const [cancelling, setCancelling] = useState<B2bMeeting | null>(null);

  const meetings = trpc.b2b.adminMeetings.useQuery({
    page,
    limit: PAGE_SIZE,
    status: statusFilter === "ALL" ? undefined : statusFilter,
    scope,
  });
  const cancel = trpc.b2b.cancelMeeting.useMutation();

  const confirmCancel = async (meeting: B2bMeeting, reason: string) => {
    try {
      await cancel.mutateAsync({ id: meeting.id, reason: reason || undefined });
      toast.success(t("meetings.cancelled"));
      setCancelling(null);
      await Promise.all([
        utils.b2b.adminMeetings.invalidate(),
        utils.b2b.stats.invalidate(),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("failed"));
    }
  };

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <AdminPageHeader
        title={t("title")}
        description={`${t("subtitle")}. ${t("meetingsDescription")}`}
      />
      <B2bSectionNav />

      <Card>
        <CardHeader>
          <CardTitle>
            {t("withCount", {
              label: t(`meetingStatus.${statusFilter}`),
              count: meetings.data?.total ?? 0,
            })}
          </CardTitle>
          <CardAction>
            <select
              value={scope}
              onChange={(event) => {
                setScope(event.target.value as B2bMeetingScope);
                setPage(1);
              }}
              className="border-input bg-background h-9 rounded-md border px-3 text-sm"
              aria-label={t("meetings.scope.label")}
            >
              {B2B_MEETING_SCOPES.map((value) => (
                <option key={value} value={value}>
                  {t(`meetings.scope.${value}`)}
                </option>
              ))}
            </select>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 overflow-x-auto">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={t("meetings.filterStatus")}
          >
            {STATUS_TABS.map((tab) => (
              <Button
                key={tab}
                size="sm"
                variant={statusFilter === tab ? "default" : "outline"}
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
              >
                {t(`meetingStatus.${tab}`)}
              </Button>
            ))}
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("meetings.columns.parties")}</TableHead>
                <TableHead>{t("meetings.columns.date")}</TableHead>
                <TableHead>{t("meetings.columns.duration")}</TableHead>
                <TableHead>{t("meetings.columns.partnership")}</TableHead>
                <TableHead>{t("meetings.columns.status")}</TableHead>
                <TableHead>{t("meetings.columns.message")}</TableHead>
                <TableHead className="w-[1%] text-end">
                  {t("meetings.columns.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AdminTableState
                colSpan={7}
                isLoading={meetings.isLoading}
                error={meetings.error?.message}
                isEmpty={!meetings.data?.items.length}
                loadingLabel={t("meetings.loading")}
                emptyLabel={t("meetings.empty")}
              />
              {meetings.data?.items.map((meeting) => (
                <TableRow key={meeting.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Party party={meeting.requester} />
                      <div className="flex items-start gap-1.5">
                        <ArrowRightIcon className="text-muted-foreground mt-0.5 size-4 shrink-0 rtl:rotate-180" />
                        <Party party={meeting.invitee} />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p>{format.dateTime(meeting.startsAt)}</p>
                    <p className="text-muted-foreground text-xs">
                      {format.timeZone(meeting.startsAt)}
                    </p>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {t("meetings.duration", {
                      minutes: meeting.durationMinutes,
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {t(`partnership.${meeting.partnershipType}`)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={MEETING_STATUS_CLASSES[meeting.status]}
                    >
                      {t(`meetingStatus.${meeting.status}`)}
                    </Badge>
                    {meeting.meetingUrl && (
                      <a
                        href={meeting.meetingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary mt-1 flex items-center gap-1 text-xs underline-offset-4 hover:underline"
                      >
                        <VideoIcon className="size-3.5" />
                        {t("meetings.room")}
                      </a>
                    )}
                  </TableCell>
                  <TableCell>
                    <p
                      className="max-w-52 truncate text-sm"
                      title={meeting.message}
                    >
                      <bdi>{meeting.message}</bdi>
                    </p>
                    {meeting.responseMessage && (
                      <p
                        className="text-muted-foreground max-w-52 truncate text-xs"
                        title={meeting.responseMessage}
                      >
                        {t("meetings.response", {
                          message: meeting.responseMessage,
                        })}
                      </p>
                    )}
                    {meeting.cancellationReason && (
                      <p
                        className="text-muted-foreground max-w-52 truncate text-xs"
                        title={meeting.cancellationReason}
                      >
                        {t("meetings.cancellation", {
                          reason: meeting.cancellationReason,
                        })}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    {canCancel(meeting) && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={cancel.isPending}
                        onClick={() => setCancelling(meeting)}
                        aria-label={t("meetings.cancelFor", {
                          requester: meeting.requester.companyName,
                          invitee: meeting.invitee.companyName,
                        })}
                      >
                        <BanIcon /> {t("actions.cancel")}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <AdminPagination
            page={page}
            totalPages={meetings.data?.totalPages ?? 1}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      {cancelling && (
        <CancelMeetingDialog
          meeting={cancelling}
          isPending={cancel.isPending}
          onClose={() => setCancelling(null)}
          onConfirm={(reason) => void confirmCancel(cancelling, reason)}
        />
      )}
    </div>
  );
}
