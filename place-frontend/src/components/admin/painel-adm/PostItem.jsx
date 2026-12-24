import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";

const TAG_TONE = {
    danger: "border-danger/40 bg-danger/12 text-danger",
    gold: "border-gold/40 bg-gold/15 text-gold",
    info: "border-info/40 bg-info/12 text-info",
    ok: "border-ok/40 bg-ok/12 text-ok",
    neutral: "border-line bg-white/5 text-ink-2",
};

export function PostItem ({ title, description, date, tagLabel, tagTone = "neutral", author, imagem, vezes = 1}) {
    return (
        <li className="flex gap-3.5 rounded-xl border border-line-soft bg-white/3 p-3.5">
            {imagem && <img src={imagem} alt="" loading="lazy" decoding="async" className="size-16 shrink-0 rounded-lg object-cover" />}
            <div className="min-w-0 flex-1">
            <div className = "flex items-start justify-between gap-2">
                <h4 className="text-[0.9375rem] font-semibold">{title}</h4>
                {tagLabel && (
                    <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-xs", TAG_TONE[tagTone])}>
                        {tagLabel}
                    </span>
                )}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{description}</p>
            <div className="mt-2.5 flex items-center justify-between text-xs text-ink-3">
                <span>{vezes > 1 ? `${vezes} vezes` : author ?? " "}</span>
                <span>{vezes > 1 ? `última em ${formatDate(date)}` : formatDate(date)}</span>
            </div>
            </div>
        </li>
    );
}
