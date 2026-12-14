"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { intlLocale } from "@/i18n/config";
import { Link, usePathname } from "@/i18n/navigation";
import { formatDate } from "@/lib/seller-dashboard-utils";
import { cn } from "@/lib/utils";
import type { B2bMeetingStatus, B2bProfile, B2bProfileStatus } from "@/lib/b2b";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  PauseCircleIcon,
  RotateCcwIcon,
  XCircleIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";

export type B2bDecision = "PUBLISHED" | "REJECTED" | "SUSPENDED";

const PROFILE_STATUS_CLASSES: Record<B2bProfileStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  PUBLISHED: "border-green-200 bg-green-50 text-green-700",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  SUSPENDED: "border-slate-300 bg-slate-100 text-slate-700",
};

export const MEETING_STATUS_CLASSES: Record<B2bMeetingStatus, string> = {
  REQUESTED: "border-sky-200 bg-sky-50 text-sky-700",
  CONFIRMED: "border-green-200 bg-green-50 text-green-700",
  DECLINED: "border-red-200 bg-red-50 text-red-700",
  CANCELLED: "border-slate-200 bg-slate-50 text-slate-600",
  EXPIRED: "border-slate-200 bg-slate-50 text-slate-500",
};

/** The decisions offered for a profile, by its current status. */
export const profileDecisions = (status: B2bProfileStatus): B2bDecision[] =>
  ({
    PENDING: ["PUBLISHED", "REJECTED"] as B2bDecision[],
    PUBLISHED: ["SUSPENDED"] as B2bDecision[],
    REJECTED: ["PUBLISHED"] as B2bDecision[],
    SUSPENDED: ["PUBLISHED"] as B2bDecision[],
  })[status];

/** « Publier », or « Republier » for a profile that was taken down. */
export const decisionLabelKey = (
  decision: B2bDecision,
  status: B2bProfileStatus,
) =>
  decision === "PUBLISHED"
    ? status === "SUSPENDED"
      ? "republish"
      : "publish"
    : decision === "REJECTED"
      ? "reject"
      : "suspend";

export const DECISION_ICONS = {
  PUBLISHED: CheckCircle2Icon,
  REJECTED: XCircleIcon,
  SUSPENDED: PauseCircleIcon,
} as const;

export function B2bProfileStatusBadge({
  status,
  short = false,
}: {
  status: B2bProfileStatus;
  short?: boolean;
}) {
  const t = useTranslations("adminB2b");
  return (
    <Badge variant="outline" className={PROFILE_STATUS_CLASSES[status]}>
      {short && status === "PENDING"
        ? t("pendingShort")
        : t(`profileStatus.${status}`)}
    </Badge>
  );
}

/** Labels shared by the tables and the detail panel. */
export function useB2bFormat() {
  const t = useTranslations("adminB2b");
  const locale = useLocale();
  const lang = intlLocale(locale);

  const country = (code: string) => {
    try {
      return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code;
    } catch {
      return code;
    }
  };
  const date = (value: string | null, withTime = false) =>
    value ? formatDate(value, withTime, locale) : null;
  /** A meeting time in the viewer's time zone, with its short name. */
  const dateTime = (value: string) =>
    new Intl.DateTimeFormat(lang, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  const timeZone = (value: string) =>
    new Intl.DateTimeFormat(lang, { timeZoneName: "short" })
      .formatToParts(new Date(value))
      .find((part) => part.type === "timeZoneName")?.value ?? "";
  const partnerships = (
    profile: Pick<B2bProfile, "partnershipTypes" | "partnershipOther">,
  ) =>
    profile.partnershipTypes.map((type) =>
      type === "OTHER" && profile.partnershipOther
        ? t("partnershipOther", { detail: profile.partnershipOther })
        : t(`partnership.${type}`),
    );
  const number = (value: number, digits = 0) =>
    value.toLocaleString(lang, { maximumFractionDigits: digits });

  return { country, date, dateTime, timeZone, partnerships, number };
}

/** Switches between the two pages of the « Rencontres B2B » area. */
export function B2bSectionNav() {
  const t = useTranslations("adminB2b");
  const pathname = usePathname();
  const links = [
    { href: "/dashboard/admin/b2b", label: t("tabs.profiles") },
    { href: "/dashboard/admin/b2b/meetings", label: t("tabs.meetings") },
  ];
  return (
    <nav aria-label={t("tabs.label")} className="flex flex-wrap gap-2 border-b">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="col-span-2 break-words">
        <bdi>{value || "—"}</bdi>
      </span>
    </div>
  );
}

/** Side panel with everything the moderator needs to decide. */
export function B2bProfileSheet({
  profile,
  isPending,
  onClose,
  onDecide,
}: {
  profile: B2bProfile;
  isPending: boolean;
  onClose: () => void;
  onDecide: (decision: B2bDecision) => void;
}) {
  const t = useTranslations("adminB2b");
  const format = useB2bFormat();
  const decisions = profileDecisions(profile.status);
  // Open at the top rather than scrolled to the first link.
  const bodyRef = useRef<HTMLDivElement>(null);

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        initialFocus={bodyRef}
        className="w-full gap-0 data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-2 pe-8">
            <B2bProfileStatusBadge status={profile.status} />
          </div>
          <SheetTitle className="text-lg">
            <bdi>{profile.companyName}</bdi>
          </SheetTitle>
          <SheetDescription>
            <bdi>{profile.representativeName}</bdi> ·{" "}
            <bdi>{profile.sector}</bdi>
          </SheetDescription>
        </SheetHeader>

        <div
          ref={bodyRef}
          tabIndex={-1}
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 outline-none"
        >
          {profile.status !== "PUBLISHED" && profile.moderationReason && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <p className="font-medium">{t("fields.moderationReason")}</p>
              <p dir="auto" className="mt-1 whitespace-pre-line">
                {profile.moderationReason}
              </p>
            </div>
          )}

          <section>
            <h3 className="mb-1 text-sm font-semibold">{t("fields.offer")}</h3>
            <p
              dir="auto"
              className="text-sm leading-relaxed break-words whitespace-pre-line"
            >
              {profile.offer}
            </p>
          </section>
          <section>
            <h3 className="mb-1 text-sm font-semibold">
              {t("fields.request")}
            </h3>
            <p
              dir="auto"
              className="text-sm leading-relaxed break-words whitespace-pre-line"
            >
              {profile.request}
            </p>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold">
              {t("fields.partnership")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {format.partnerships(profile).map((label) => (
                <Badge key={label} variant="secondary">
                  <bdi>{label}</bdi>
                </Badge>
              ))}
            </div>
          </section>

          <section className="divide-y">
            <Row
              label={t("fields.representative")}
              value={profile.representativeName}
            />
            <Row
              label={t("fields.member")}
              value={
                <>
                  {profile.userName || "—"}
                  {profile.userEmail && (
                    <span className="text-muted-foreground block" dir="ltr">
                      {profile.userEmail}
                    </span>
                  )}
                </>
              }
            />
            <Row
              label={t("fields.location")}
              value={[profile.city, format.country(profile.countryCode)]
                .filter(Boolean)
                .join(", ")}
            />
            <Row label={t("fields.sector")} value={profile.sector} />
            <Row
              label={t("fields.categories")}
              value={profile.categories.map((c) => c.name).join(", ")}
            />
            <Row
              label={t("fields.shop")}
              value={
                profile.businessId && (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {profile.businessLogoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile.businessLogoUrl}
                        alt=""
                        className="bg-muted size-6 rounded object-cover"
                      />
                    )}
                    <span>{profile.businessName}</span>
                    <Link
                      href={`/dashboard/admin/businesses/${profile.businessId}`}
                      className="text-primary text-xs underline-offset-4 hover:underline"
                    >
                      {t("fields.openShop")}
                    </Link>
                  </span>
                )
              }
            />
            <Row
              label={t("fields.freeSlots")}
              value={format.number(profile.freeSlotsCount)}
            />
            <Row
              label={t("fields.meetings")}
              value={format.number(profile.meetingsCount)}
            />
            <Row
              label={t("fields.createdAt")}
              value={format.date(profile.createdAt, true)}
            />
            <Row
              label={t("fields.updatedAt")}
              value={format.date(profile.updatedAt, true)}
            />
            <Row
              label={t("fields.publishedAt")}
              value={format.date(profile.publishedAt, true)}
            />
          </section>

          <section>
            <h3 className="mb-1 text-sm font-semibold">
              {t("fields.contact")}
            </h3>
            <div className="divide-y">
              <Row
                label={t("fields.address")}
                value={profile.contact?.address}
              />
              <Row label={t("fields.poBox")} value={profile.contact?.poBox} />
              <Row
                label={t("fields.phone")}
                value={
                  profile.contact?.phone && (
                    <a href={`tel:${profile.contact.phone}`} dir="ltr">
                      {profile.contact.phone}
                    </a>
                  )
                }
              />
              <Row
                label={t("fields.email")}
                value={
                  profile.contact?.email && (
                    <a
                      href={`mailto:${profile.contact.email}`}
                      className="break-all"
                      dir="ltr"
                    >
                      {profile.contact.email}
                    </a>
                  )
                }
              />
            </div>
          </section>
        </div>

        <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
          {decisions.map((decision) => {
            const Icon =
              decision === "PUBLISHED" && profile.status === "SUSPENDED"
                ? RotateCcwIcon
                : DECISION_ICONS[decision];
            return (
              <Button
                key={decision}
                variant={decision === "PUBLISHED" ? "default" : "outline"}
                disabled={isPending}
                onClick={() => onDecide(decision)}
              >
                <Icon />{" "}
                {t(`actions.${decisionLabelKey(decision, profile.status)}`)}
              </Button>
            );
          })}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** Refusing or suspending a profile needs a reason, sent to the member. */
export function B2bReasonDialog({
  profile,
  decision,
  isPending,
  onClose,
  onConfirm,
}: {
  profile: B2bProfile;
  decision: "REJECTED" | "SUSPENDED";
  isPending: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const t = useTranslations("adminB2b");
  const [reason, setReason] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (reason.trim()) onConfirm(reason.trim());
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t(`reasonDialog.${decision}.title`)}</DialogTitle>
            <DialogDescription>
              {t(`reasonDialog.${decision}.description`, {
                name: profile.companyName,
              })}
            </DialogDescription>
          </DialogHeader>
          {decision === "SUSPENDED" && (
            <p className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
              {t("reasonDialog.suspendWarning")}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="b2b-reason">{t("reasonDialog.reason")}</Label>
            <Textarea
              id="b2b-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={500}
              required
              placeholder={t("reasonDialog.placeholder")}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              {t("actions.back")}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isPending || !reason.trim()}
            >
              {isPending
                ? t("actions.sending")
                : t(
                    `actions.${decision === "REJECTED" ? "reject" : "suspend"}`,
                  )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
