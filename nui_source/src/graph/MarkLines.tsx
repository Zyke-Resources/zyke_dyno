import type { Labels, Marks, Units } from "../types";
import type { Frame } from "./paths";
import { getMarkLines, getMarkName } from "./marks";

interface MarkLinesProps {
    frame: Frame;
    marks: Marks;
    units: Units;
    labels: Labels;
    // The lines go under the traces and their labels over them, so each part is drawn on its own
    part: "lines" | "labels";
    classes: { stock: string; full: string; label: string };
    // The labels' font size in pixels, to stand them clear of their line
    textSize: number;
}

// The thin lines across the graph at the model's stock and full build peak power, each named with its value
const MarkLines = ({ frame, marks, units, labels, part, classes, textSize }: MarkLinesProps) => {
    const lines = getMarkLines(frame, marks, units);
    const unit = labels[units.power] ?? units.power;

    if (part === "lines") {
        return (
            <g>
                {lines.map((line) => (
                    <line key={line.kind} className={line.kind === "stock" ? classes.stock : classes.full} x1={0} x2={frame.width} y1={line.y} y2={line.y} />
                ))}
            </g>
        );
    }

    return (
        <g>
            {lines.map((line) => (
                <text key={line.kind} className={classes.label} x={textSize * 0.5} y={line.below ? line.y + textSize + 3 : line.y - textSize * 0.35}>
                    {`${getMarkName(line.kind, labels)} ${Math.round(line.value)} ${unit}`}
                </text>
            ))}
        </g>
    );
};

export default MarkLines;
