import type { Compare, Curve, Labels, Units } from "../types";
import Axes from "./Axes";
import MarkLines from "./MarkLines";
import Series from "./Series";
import { getFrame } from "./frame";
import styles from "./DynoGraph.module.css";

interface DynoGraphProps {
    curve: Curve;
    compare?: Compare;
    units: Units;
    labels: Labels;
    revealed?: number;
    width: number;
    height: number;
}

const margin = { top: 34, right: 64, bottom: 56, left: 64 };

const markClasses = { stock: styles.markStock, full: styles.markFull, label: styles.markLabel };

// The dyno sheet's graph: power and torque against rpm, this run over the car's last run and its first, with the
// model's stock and full build marked across it
const DynoGraph = ({ curve, compare, units, labels, revealed, width, height }: DynoGraphProps) => {
    const others = [compare?.first?.curve, compare?.previous?.curve].filter((other): other is Curve => Boolean(other));
    const marks = curve.marks;
    const frame = getFrame([curve, ...others], units, width - margin.left - margin.right, height - margin.top - margin.bottom, marks);

    return (
        <svg className={styles.graph} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
            <g transform={`translate(${margin.left}, ${margin.top})`}>
                <Axes frame={frame} powerLabel={labels[units.power] ?? units.power} torqueLabel={labels[units.torque] ?? units.torque} rpmLabel={labels.rpm ?? "rpm"} />
                {marks && <MarkLines frame={frame} marks={marks} units={units} labels={labels} part="lines" classes={markClasses} textSize={15} />}
                {compare?.first?.curve && <Series frame={frame} curve={compare.first.curve} units={units} kind="first" />}
                {compare?.previous?.curve && <Series frame={frame} curve={compare.previous.curve} units={units} kind="previous" />}
                <Series frame={frame} curve={curve} units={units} revealed={revealed} kind="live" />
                {marks && <MarkLines frame={frame} marks={marks} units={units} labels={labels} part="labels" classes={markClasses} textSize={15} />}
            </g>
        </svg>
    );
};

export default DynoGraph;
