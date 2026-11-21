import type { Labels, Marks, Units } from "../types";
import type { Frame } from "./paths";
import { toPower } from "./units";

// A model that takes no upgrades has its full build within this share of its stock
const sameShare = 0.005;

export type MarkKind = "stock" | "full" | "same";

export interface MarkLine {
    kind: MarkKind;
    y: number;
    // In the power unit
    value: number;
    // The stock label stands under its line and the full build's over it, so the two never meet
    below: boolean;
}

export const getMarkLines = (frame: Frame, marks: Marks, units: Units): MarkLine[] => {
    const line = (kind: MarkKind, kw: number, below: boolean): MarkLine => {
        const value = toPower(kw, units.power);

        return { kind, y: frame.height - (value / frame.maxPower) * frame.height, value, below };
    };

    if (marks.full - marks.stock <= marks.full * sameShare) return [line("same", marks.full, false)];

    return [line("stock", marks.stock, true), line("full", marks.full, false)];
};

export const getMarkName = (kind: MarkKind, labels: Labels) => {
    if (kind === "same") return `${labels.stock ?? ""} · ${labels.fullBuild ?? ""}`;

    return (kind === "stock" ? labels.stock : labels.fullBuild) ?? "";
};

// Percent of its full build the car makes at the wheels, nil for a run without marks
export const getShare = (wheelKw: number, marks?: Marks) => (marks && marks.full > 0 ? (wheelKw / marks.full) * 100 : undefined);

// Past its full build, as only a tune beyond what a customs shop fits takes a car
export const isOverFull = (share: number) => Math.round(share) > 100;
