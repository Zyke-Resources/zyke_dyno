import { formatNumber } from "../graph/live";
import { getShare, isOverFull } from "../graph/marks";
import type { Marks } from "../types";
import Readout from "./Readout";

interface ShareReadoutProps {
    // Wheel kW measured so far, null before the pull has drawn anything
    wheelKw: number | null;
    marks?: Marks;
    label?: string;
}

// How much of its full build the car makes, which stands out once a tune takes it past what a customs shop fits
const ShareReadout = ({ wheelKw, marks, label }: ShareReadoutProps) => {
    if (!marks) return null;

    const share = wheelKw === null ? undefined : getShare(wheelKw, marks);

    return <Readout size="small" label={label ?? ""} value={share === undefined ? "-" : formatNumber(share)} unit="%" tone={share !== undefined && isOverFull(share) ? "over" : undefined} />;
};

export default ShareReadout;
