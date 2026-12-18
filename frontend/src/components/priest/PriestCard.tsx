import React from "react";
import { Link } from "react-router-dom";
import { Priest } from "@/types/priest.types";
import { Button } from "@/components/ui/button";
import { formatINR, getInitials, formatLocalityName } from "@/lib/utils";
import {
  Star,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Languages,
  Clock,
  Flame,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from "lucide-react";

interface PriestCardProps {
  priest: Priest;
  tempPincode?: string;
  tempLocation?: string;
}

/**
 * PriestCard
 * Strictly Flex-only layout with pure white canvas,
 * hairline amber borders, golden avatar ring, solid vermilion & saffron pills,
 * and responsive card lift & button tap feedback.
 */
export const PriestCard: React.FC<PriestCardProps> = ({ priest, tempPincode, tempLocation }) => {
  const activeServices = priest.services || [];
  const prices = activeServices.map((s) => s.price);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 2100;

  const hasValidScore =
    typeof priest.matchScore === "number" &&
    Number.isFinite(priest.matchScore) &&
    priest.matchScore >= 0 &&
    priest.matchScore <= 100;

  const validBreakdown = Array.isArray(priest.scoreBreakdown)
    ? priest.scoreBreakdown.filter(
        (f) =>
          f &&
          typeof f.label === "string" &&
          typeof f.reason === "string" &&
          (f.status === "matched" ||
            f.status === "partial" ||
            f.status === "unmatched" ||
            f.status === "not_specified")
      )
    : [];

  const displayName = priest.displayName || priest.fullName;
  const hasReviews = Boolean(
    priest.reviewCount &&
    priest.reviewCount > 0 &&
    priest.rating &&
    Number(priest.rating) > 0,
  );
  const ratingValue = hasReviews ? Number(priest.rating).toFixed(1) : null;
  const reviewTotal = priest.reviewCount || 0;
  const completedPujas = priest.completedPujas ?? 0;

  // Serviced areas preview (only place names)
  const serviceAreasPreview =
    priest.serviceAreas && priest.serviceAreas.length > 0
      ? priest.serviceAreas
          .map(formatLocalityName)
          .filter(Boolean)
          .slice(0, 3)
          .join(", ")
      : priest.city;

  const detailParams = new URLSearchParams();
  if (tempPincode) detailParams.set('tempPincode', tempPincode);
  if (tempLocation) detailParams.set('tempLocation', tempLocation);
  const detailQs = detailParams.toString();
  const priestDetailUrl = detailQs ? `/priests/${priest.id}?${detailQs}` : `/priests/${priest.id}`;

  return (
    <div className="w-full bg-white border-2 border-amber-200 hover:border-amber-400 rounded-xl shadow-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl overflow-hidden flex flex-col md:flex-row items-stretch justify-between p-3.5 sm:p-6 gap-3.5 sm:gap-5 group">
      {/* 1. Left Section: Priest Photo & Trust Badges */}
      <div className="flex flex-row md:flex-col items-center gap-3 sm:gap-4 md:gap-3 shrink-0 md:w-28">
        <div className="relative shrink-0">
          {priest.profileImageUrl ? (
            <img
              src={priest.profileImageUrl}
              alt={displayName}
              className="h-16 w-16 sm:h-24 sm:w-24 rounded-md object-cover ring-2 ring-amber-400 bg-amber-50 shadow-xs"
              loading="lazy"
            />
          ) : (
            <div className="h-16 w-16 sm:h-24 sm:w-24 rounded-md bg-brand-maroon text-amber-100 flex items-center justify-center font-serif text-lg sm:text-2xl font-bold ring-2 ring-amber-400 shadow-xs select-none">
              {getInitials(displayName)}
            </div>
          )}
          <div
            className="absolute -bottom-1 -right-1 bg-red-700 text-white rounded-full p-0.5 sm:p-1 shadow-sm border-2 border-white"
            title="Gurukul Lineage Verified"
          >
            <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </div>
        </div>

        {/* Rating & Review Counter Pill */}
        <div className="flex flex-1 md:flex-none flex-col md:items-center gap-1 w-full min-w-0">
          <div className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-sm bg-amber-100 text-stone-950 border border-amber-300 text-xs font-bold shadow-2xs w-full text-center">
            <Star
              className={`h-3.5 w-3.5 shrink-0 ${hasReviews ? "fill-amber-500 text-amber-500" : "text-stone-400"}`}
            />
            {hasReviews ? (
              <>
                <span>{ratingValue}</span>
                <span className="text-stone-600 text-[11px]">
                  ({reviewTotal})
                </span>
              </>
            ) : (
              <span className="text-stone-700 font-medium text-[11px] truncate">
                No ratings yet
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Middle Section: Identity, Verified Pills & Ritual Badges */}
      <div className="flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div className="space-y-2">
          {/* Header Row: Name, Location, Badges */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={priestDetailUrl}
                className="text-lg sm:text-xl font-bold font-serif text-stone-900 group-hover:text-red-700 transition-colors"
              >
                {displayName}
              </Link>

              {/* Vedic Verified Pill */}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-red-700 text-white text-[11px] font-semibold shadow-2xs">
                <ShieldCheck className="h-3 w-3" />
                <span>Vedic Verified</span>
              </span>

              {/* Years of Experience Pill */}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-amber-400 text-stone-950 text-[11px] font-bold shadow-2xs">
                <Clock className="h-3 w-3 text-stone-950" />
                <span>{priest.experienceYears}+ Yrs Exp</span>
              </span>

              {/* Verified Completed Puja Count Pill */}
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-red-950 text-white text-[11px] font-semibold"
                title="Real verified ceremonies conducted"
              >
                <Flame className="h-3 w-3 text-amber-400" />
                <span>
                  {completedPujas} {completedPujas === 1 ? "Puja" : "Pujas"}
                </span>
              </span>
            </div>

            {/* Servicing City */}
            <div className="flex items-center gap-1 text-xs text-stone-700 font-semibold shrink-0">
              <MapPin className="h-3.5 w-3.5 text-red-700 shrink-0" />
              <span>
                {priest.city}, {priest.state}
              </span>
            </div>
          </div>

          {/* Bio snippet */}
          <p className="text-xs text-stone-600 leading-relaxed line-clamp-2 min-h-[2.5rem]">
            {priest.bio ||
              "Accredited Vedic purohit conducting authentic household ceremonies with full vidhi guidance."}
          </p>
        </div>

        {/* Languages */}
        <div className="flex flex-col gap-2 pt-2 border-t border-amber-100">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-600">
            <div className="flex items-center gap-1">
              <Languages className="h-3.5 w-3.5 text-red-700" />
              <span>{priest.languages?.join(", ") || "Sanskrit, Hindi"}</span>
            </div>
            {serviceAreasPreview && (
              <div className="flex items-center gap-1 text-stone-500">
                <span>•</span>
                <span>Areas: {serviceAreasPreview}</span>
              </div>
            )}
          </div>

          {validBreakdown.length > 0 && (
            <div className="pt-2 border-t border-amber-100/80 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                Why this priest matches
              </p>
              <div className="flex flex-wrap gap-1.5">
                {validBreakdown.map((factor) => {
                  const statusConfig =
                    factor.status === "matched"
                      ? {
                          Icon: CheckCircle2,
                          statusText: "Matched",
                          classes: "bg-emerald-50 border-emerald-200 text-emerald-900",
                          iconClass: "text-emerald-700",
                        }
                      : factor.status === "partial"
                        ? {
                            Icon: AlertCircle,
                            statusText: "Partial",
                            classes: "bg-amber-50 border-amber-200 text-amber-900",
                            iconClass: "text-amber-700",
                          }
                        : factor.status === "not_specified"
                          ? {
                              Icon: AlertCircle,
                              statusText: "Not Specified",
                              classes: "bg-stone-50 border-stone-200 text-stone-600",
                              iconClass: "text-stone-400",
                            }
                          : {
                              Icon: XCircle,
                              statusText: "Unmatched",
                              classes: "bg-red-50 border-red-200 text-red-900",
                              iconClass: "text-red-700",
                            };
                  const { Icon, statusText, classes, iconClass } = statusConfig;

                  return (
                    <span
                      key={factor.key}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[11px] ${classes}`}
                      aria-label={`${factor.label} (${statusText}): ${factor.reason}`}
                    >
                      <Icon className={`h-3 w-3 shrink-0 ${iconClass}`} aria-hidden="true" />
                      <span className="font-semibold">{factor.label}:</span>
                      <span>{factor.reason}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2.5 Match Score & Breakdown Panel (inspired by reference) */}
      {(hasValidScore || validBreakdown.length > 0) && (
        <div className="flex flex-col justify-between rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 md:w-56 shrink-0 space-y-3">
          {hasValidScore && (() => {
            const pct = Math.round(priest.matchScore!);
            const isGreat = pct >= 75;
            const isGood = pct >= 50;
            const arcColor = isGreat ? '#16a34a' : isGood ? '#d97706' : '#dc2626';
            const badgeBg = isGreat
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : isGood
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-red-50 border-red-200 text-red-900';
            const titleText = isGreat ? 'Great Match!' : isGood ? 'Good Match' : 'Partial Match';
            const subText = isGreat
              ? 'Matches most of your requirements.'
              : isGood
                ? 'Matches several of your preferences.'
                : 'Matches some of your criteria.';

            // Semi-circle arc (radius 36, circumference = PI * 36 ≈ 113.1)
            const r = 36;
            const halfCirc = Math.PI * r;
            const dashOffset = halfCirc - (pct / 100) * halfCirc;

            return (
              <div className="space-y-2.5">
                <div className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 ${badgeBg}`}>
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" style={{ color: arcColor }} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight">{titleText}</p>
                    <p className="text-[10px] opacity-85 leading-snug">{subText}</p>
                  </div>
                </div>

                <div className="flex flex-col items-center" aria-label={`${pct} percent match`}>
                  <div className="relative w-24 h-14 flex items-end justify-center">
                    <svg className="w-24 h-14" viewBox="0 0 90 50" aria-hidden="true">
                      <path
                        d="M 9 45 A 36 36 0 0 1 81 45"
                        fill="none"
                        stroke="#e7e5e4"
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 9 45 A 36 36 0 0 1 81 45"
                        fill="none"
                        stroke={arcColor}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={halfCirc}
                        strokeDashoffset={dashOffset}
                      />
                    </svg>
                    <span className="absolute bottom-0 text-lg font-extrabold text-stone-900 leading-none">
                      {pct}%
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold text-stone-500 mt-0.5">
                    Match Score
                  </span>
                </div>
              </div>
            );
          })()}

          {validBreakdown.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-amber-200/70">
              <p className="text-[11px] font-bold text-stone-800">Match Breakdown</p>
              <div className="space-y-1.5">
                {validBreakdown.map((factor) => {
                  const score = Math.min(Math.max(Math.round(factor.score ?? 0), 0), 100);
                  const barColor =
                    factor.status === 'matched'
                      ? 'bg-emerald-600'
                      : factor.status === 'partial'
                        ? 'bg-amber-500'
                        : factor.status === 'not_specified'
                          ? 'bg-stone-300'
                          : 'bg-red-400';

                  return (
                    <div key={factor.key} className="flex items-center gap-2 text-[10px]">
                      <span className="w-16 text-stone-600 font-medium truncate">
                        {factor.label}
                      </span>
                      <div className="flex-1 h-1.5 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                      <span className="w-7 text-right font-semibold text-stone-700">
                        {score}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Right Section: Starting Dakshina & Solid Red CTA */}
      <div className="flex flex-col sm:flex-row md:flex-col justify-between md:justify-center items-stretch sm:items-center md:items-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 md:border-l md:border-amber-200 md:pl-6 shrink-0 md:w-48">
        <div className="flex items-center justify-between sm:flex-col sm:items-start md:items-end text-left md:text-right space-y-0 sm:space-y-0.5">
          <div>
            <span className="text-[11px] text-stone-500 font-semibold uppercase tracking-wider block">
              Starting Dakshina
            </span>
            <div className="flex items-baseline md:justify-end gap-1">
              <span className="text-2xl font-bold text-red-800 font-serif">
                {formatINR(minPrice)}
              </span>
            </div>
          </div>
          <div className="inline-flex items-center gap-1 text-[10px] text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded-sm border border-emerald-200 shrink-0">
            <CheckCircle2 className="h-2.5 w-2.5 text-emerald-700" />
            <span>Cash after puja</span>
          </div>
        </div>

        <Button
          asChild
          className="bg-red-700 hover:bg-red-800 text-white font-bold px-5 h-10 rounded-md shadow-sm active:scale-[0.98] transition-all duration-150 cursor-pointer w-full"
        >
          <Link
            to={priestDetailUrl}
            className="flex items-center justify-center gap-2 text-xs font-bold w-full"
          >
            <span>Book Purohit</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default PriestCard;
