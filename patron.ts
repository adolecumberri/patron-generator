type DIRECTION_VALUES = "TOP" | "BOTTOM" | "RIGHT" | "LEFT";

type PATRON_TYPE_VALUES = "butt" | "round" | "square";

type SIZE_PRESET = "XS" | "S" | "M" | "L" | "XL" | "XXL";

type SIZE_INPUT = `${number}%` | `${number}px` | SIZE_PRESET;

interface lastPatron {
    isCreatingPatron: boolean;
    isReusingLastPattern: boolean;
    lastBinaryPatron: number[][];
}

type lineEndCalcFunction = (arg: {
    referenceSize: number;
    i: number;
    stats: Patron["stats"];
}) => number;

type lineEnd = {
    value: lineEndCalcFunction | undefined;
    lastUsedRange: number[];
};

interface StrokeGeometry {
    startInset: number;
    endCoord: number;
    dasharray: number[];
}

class Patron {
    private DENSITY_VALUES = {
        VERY_LOW: 15,
        LOW: 30,
        MEDIUM: 55,
        HIGH: 75,
        VERY_HIGH: 95,
    } as const; // probability (%) of a 1 (painted dot)

    private SIZE_VALUES = {
        XS: 3,
        S: 4,
        M: 6,
        L: 9,
        XL: 12,
        XXL: 15,
    } as const; // percentage (%) of the container's minor dimension

    private currentBinaryLine: number[] = [];
    private _customLineEnd: lineEnd = {
        value: undefined,
        lastUsedRange: [],
    };
    private _density: keyof typeof this.DENSITY_VALUES = "MEDIUM";
    private _direction: DIRECTION_VALUES = "RIGHT";
    private _gap: number = 1;
    private hasBorder: boolean = true;
    private _isReusingLastPattern: lastPatron = {
        isCreatingPatron: false,
        isReusingLastPattern: false,
        lastBinaryPatron: [],
    };
    private _maxNumberOfLines: number | undefined = undefined;
    private nextLineY: number = 0;
    private _patternType: PATRON_TYPE_VALUES = "round";
    private _size: { value: number; isPercentage: boolean } = {
        value: 4,
        isPercentage: false,
    };
    private stats = {
        zeroProb: 45,
        oneProb: 55,
        numberOfDots: 0,
        numberOfLines: 0,
        maxFittingLines: 0,
        directionReference: "offsetWidth" as "offsetHeight" | "offsetWidth",
        sizeReference: "offsetHeight" as "offsetHeight" | "offsetWidth",
        dotSize: 0,
        strokeColor: "#f8a100",
        lineGap: 0,
        marginGap: 0,
        totalPatronSize: 0,
        referenceSize: 0,
        maxPatronSize: 0,
    };
    private strokeDasharray: number[] = [];
    private _track: { ro: ResizeObserver; e: HTMLElement }[] = [];
    private _isBackgroundImage = false;
    private _uid = 0;

    constructor(
        config: Partial<
            Omit<
                Patron,
                | "size"
                | "createPatron"
                | "displayInfoInConsole"
                | "addTrackingElement"
                | "removeTrackingElement"
                | "getStats"
            > & {
                size: SIZE_INPUT;
            }
        > = {}
    ) {
        // Sync derived stats with defaults before applying user config
        this.density = this._density;
        this.direction = this._direction;
        this.patternType = this._patternType;

        if (config) {
            Object.assign(this, config);
        }
        this._uid = Math.round(Math.random() * 100000);
    }

    addTrackingElement(element: HTMLElement) {
        if (this._track.some(({ e }) => e === element)) return;

        const throttle = (f: Function, delay: number) => {
            let timer: ReturnType<typeof setTimeout> | undefined;
            return (...args: any[]) => {
                if (timer !== undefined) clearTimeout(timer);
                timer = setTimeout(() => f.apply(this, args), delay);
            };
        };

        const entry = {
            e: element,
            ro: new ResizeObserver(
                throttle(() => {
                    this.createPatron(element);
                }, 50)
            ),
        };

        entry.ro.observe(element);
        this._track.push(entry);
    }

    private createLine = (lineIndex: number) => {
        const line: number[] = new Array(this.stats.numberOfDots);

        for (let j = 0; j < this.stats.numberOfDots; j++) {
            line[j] = this.getDot();
        }

        this.currentBinaryLine = line;
        this._isReusingLastPattern.lastBinaryPatron[lineIndex] = line;
    };

    private restoreOrExtendLine = (lineIndex: number) => {
        let saved = this._isReusingLastPattern.lastBinaryPatron[lineIndex];
        if (!saved) {
            this.createLine(lineIndex);
            return;
        }
        if (saved.length < this.stats.numberOfDots) {
            const extended = saved.slice();
            for (let j = saved.length; j < this.stats.numberOfDots; j++) {
                extended[j] = this.getDot();
            }
            this._isReusingLastPattern.lastBinaryPatron[lineIndex] = extended;
            saved = extended;
        }
        this.currentBinaryLine = saved.slice(0, this.stats.numberOfDots);
    };

    private createLineEnd = ({
        referenceSize,
        i,
        stats,
    }: {
        referenceSize: number;
        i: number;
        stats: Patron["stats"];
    }) => {
        // Consistently return a line length in [0, referenceSize] for all 4 directions
        let length = referenceSize;

        if (this.customLineEnd) {
            length = this.customLineEnd({ referenceSize, i, stats });
        }

        if (!Number.isFinite(length)) {
            length = referenceSize;
        }
        length = Math.max(0, Math.min(referenceSize, length));

        this._customLineEnd.lastUsedRange[i] = length;
        return length;
    };

    private buildStrokeGeometry = (
        binaryLine: number[],
        dotSize: number,
        lineLength: number
    ): StrokeGeometry | null => {
        if (lineLength <= 0 || dotSize <= 0 || binaryLine.length === 0) {
            return null;
        }

        if (!this.hasBorder) {
            // stroke-linecap="butt": dashes have exact nominal length (no endcap overhang)
            const hasAnyOne = binaryLine.some((v) => v === 1);
            if (!hasAnyOne) return null;

            const solution: number[] = [];
            let i = 0;

            if (binaryLine[0] === 0) {
                // With linecap="butt", a 0-length dash renders nothing
                solution.push(0);
            }

            while (i < binaryLine.length) {
                const val = binaryLine[i];
                let runLength = 0;
                while (i < binaryLine.length && binaryLine[i] === val) {
                    runLength++;
                    i++;
                }
                solution.push(this.round(runLength * dotSize, 100));
            }

            // Ensure even number of entries so SVG never repeats the pattern inverted
            if (solution.length % 2 === 1) {
                solution.push(this.round(lineLength + dotSize * 2, 100));
            }

            this.strokeDasharray = solution;
            return {
                startInset: 0,
                endCoord: this.round(lineLength, 100),
                dasharray: solution,
            };
        }

        // stroke-linecap="round" or "square":
        // Each dash [a, b] renders visual ink over [a - d/2, b + d/2].
        // A run of k >= 1 ones occupying [j*d, (j+k)*d] requires:
        //   a = j*d + d/2, b = (j+k)*d - d/2 => dash length = (k - 1) * d.
        // A gap of m >= 1 zeros between two runs requires:
        //   gap length = (m + 1) * d.
        // Note: (k - 1)*d + (m + 1)*d = (k + m)*d (exact grid pitch, zero drift).
        const firstOne = binaryLine.indexOf(1);
        if (firstOne === -1) return null;

        const halfDot = dotSize / 2;
        const startInset = firstOne * dotSize + halfDot;
        const endCoord = lineLength - halfDot;

        if (endCoord < startInset) {
            // No painted dot fits within [0, lineLength] without overflowing
            return null;
        }

        const solution: number[] = [];
        let i = firstOne;

        while (i < binaryLine.length) {
            const val = binaryLine[i];
            let runLength = 0;
            while (i < binaryLine.length && binaryLine[i] === val) {
                runLength++;
                i++;
            }

            if (val === 1) {
                solution.push(this.round((runLength - 1) * dotSize, 100));
            } else {
                solution.push(this.round((runLength + 1) * dotSize, 100));
            }
        }

        // Ensure even number of entries so SVG never repeats the pattern inverted
        if (solution.length % 2 === 1) {
            solution.push(this.round(lineLength + dotSize * 2, 100));
        }

        this.strokeDasharray = solution;

        // Add tiny epsilon (0.01px) so a 0-length dot positioned right at endCoord
        // is reliably rendered across all browser SVG engines without altering visuals.
        const adjustedEnd =
            endCoord === startInset ? startInset + 0.01 : endCoord + 0.01;

        return {
            startInset: this.round(startInset, 100),
            endCoord: this.round(adjustedEnd, 100),
            dasharray: solution,
        };
    };

    createPatron = (container: HTMLElement) => {
        const width = container.offsetWidth;
        const height = container.offsetHeight;
        if (width <= 0 || height <= 0) return;

        const referenceSize = container[this.stats.directionReference];
        const maxPatronSize = container[this.stats.sizeReference];
        const minorDimension = Math.min(width, height);

        // Compute dotSize first so numberOfDots uses actual pixel dotSize (never percentage fraction)
        const rawDotSize = this._size.isPercentage
            ? minorDimension * this.size
            : this.size;
        this.stats.dotSize = Math.max(1, this.round(rawDotSize, 100));
        this.stats.numberOfDots = Math.max(
            1,
            Math.ceil(referenceSize / this.stats.dotSize)
        );
        this.stats.lineGap = this.round(this.stats.dotSize * this.gap, 100);
        this.stats.referenceSize = referenceSize;
        this.stats.maxPatronSize = maxPatronSize;

        // Closed-form line count & symmetric centering margin:
        // N lines occupy N*dotSize + (N - 1)*lineGap = dotSize + (N - 1)*pitch <= maxPatronSize
        const pitch = this.stats.dotSize + this.stats.lineGap;
        const maxFittingLines =
            maxPatronSize >= this.stats.dotSize && pitch > 0
                ? Math.floor((maxPatronSize - this.stats.dotSize) / pitch) + 1
                : 0;
        const numberOfLines =
            this._maxNumberOfLines !== undefined
                ? Math.min(maxFittingLines, Math.max(0, this._maxNumberOfLines))
                : maxFittingLines;

        this.stats.maxFittingLines = maxFittingLines;
        this.stats.numberOfLines = numberOfLines;

        const totalPatronSize =
            numberOfLines > 0
                ? this.round(
                      this.stats.dotSize + (numberOfLines - 1) * pitch,
                      100
                  )
                : 0;
        const marginGap = Math.max(
            0,
            this.round((maxPatronSize - totalPatronSize) / 2, 100)
        );

        this.stats.totalPatronSize = totalPatronSize;
        this.stats.marginGap = marginGap;
        this._customLineEnd.lastUsedRange = [];

        const shouldReuse =
            this.isReusingLastPattern &&
            !this._isReusingLastPattern.isCreatingPatron &&
            this._isReusingLastPattern.lastBinaryPatron.length > 0;

        if (!shouldReuse) {
            this._isReusingLastPattern.lastBinaryPatron = [];
        }

        let svgLines = "";

        for (let i = 0; i < numberOfLines; i++) {
            this.nextLineY = this.round(
                marginGap + this.stats.dotSize / 2 + i * pitch,
                100
            );

            if (shouldReuse) {
                this.restoreOrExtendLine(i);
            } else {
                this.createLine(i);
            }

            const lineLength = this.createLineEnd({
                referenceSize,
                i,
                stats: this.stats,
            });

            const geometry = this.buildStrokeGeometry(
                this.currentBinaryLine,
                this.stats.dotSize,
                lineLength
            );
            if (!geometry) continue;

            const { startInset, endCoord } = geometry;

            if (this._direction === "TOP") {
                // Anchored at bottom edge (y = referenceSize), extending upward toward 0
                svgLines += this.transformBinaryLineeToSVG(
                    this.nextLineY,
                    this.round(referenceSize - startInset, 100),
                    this.nextLineY,
                    this.round(referenceSize - endCoord, 100)
                );
            } else if (this._direction === "BOTTOM") {
                // Anchored at top edge (y = 0), extending downward toward referenceSize
                svgLines += this.transformBinaryLineeToSVG(
                    this.nextLineY,
                    startInset,
                    this.nextLineY,
                    endCoord
                );
            } else if (this._direction === "RIGHT") {
                // Anchored at left edge (x = 0), extending rightward toward referenceSize
                svgLines += this.transformBinaryLineeToSVG(
                    startInset,
                    this.nextLineY,
                    endCoord,
                    this.nextLineY
                );
            } else if (this._direction === "LEFT") {
                // Anchored at right edge (x = referenceSize), extending leftward toward 0
                svgLines += this.transformBinaryLineeToSVG(
                    this.round(referenceSize - startInset, 100),
                    this.nextLineY,
                    this.round(referenceSize - endCoord, 100),
                    this.nextLineY
                );
            }
        }

        this._isReusingLastPattern.isCreatingPatron = false;

        const finalSVG = `<svg
            class="patron-svg patron-svg-${this._uid}"
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            xml:space="preserve"
            width="${width}"
            height="${height}"
            viewBox="0 0 ${width} ${height}"
        >${svgLines}</svg>`;

        const existingSvg = container.querySelector(
            `.patron-svg-${this._uid}`
        ) as HTMLElement | null;

        if (!this.isBackgroundImage) {
            if (existingSvg) existingSvg.remove();
            if (container.style.backgroundImage.includes("data:image/svg+xml")) {
                container.style.backgroundImage = "";
            }
            const parsed = new DOMParser().parseFromString(
                finalSVG,
                "image/svg+xml"
            );
            const svgNode = document.importNode(parsed.documentElement, true);
            container.appendChild(svgNode);
        } else {
            if (existingSvg) existingSvg.remove();
            const encoded = window.btoa(finalSVG);
            container.style.backgroundImage = `url("data:image/svg+xml;base64,${encoded}")`;
        }
    };

    getStats = () => ({ ...this.stats });

    displayInfoInConsole = () => {
        console.table({
            density: this.density,
            direction: this.direction,
            patternType: this.patternType,
            size: this.size,
            gap: this.gap,
            oneProb: this.stats.oneProb,
            zeroProb: this.stats.zeroProb,
            isReusingLastPattern: this.isReusingLastPattern,
            lineEndVariation: this._customLineEnd.lastUsedRange.length,
            dotSize: this.stats.dotSize,
            lineGap: this.stats.lineGap,
            marginGap: this.stats.marginGap,
            numberOfLines: this.stats.numberOfLines,
            numberOfDots: this.stats.numberOfDots,
        });
    };

    private getDot = () => Number(Math.random() * 100 < this.stats.oneProb);

    removeTrackingElement(element: HTMLElement) {
        const index = this._track.findIndex(({ e }) => e === element);
        if (index !== -1) {
            this._track[index].ro.disconnect();
            this._track.splice(index, 1);
        }
    }

    private round = (num: number, base: number = 10) =>
        Math.round(num * base) / base;

    private transformBinaryLineeToSVG = (
        x1: number,
        y1: number,
        x2: number,
        y2: number
    ) => {
        return `<line
                    x1="${x1}"
                    y1="${y1}"
                    x2="${x2}"
                    y2="${y2}"
                    stroke="${this.stats.strokeColor}"
                    stroke-width="${this.stats.dotSize}"
                    stroke-dasharray="${this.strokeDasharray.join(" ")}"
                    stroke-linecap="${this.patternType}"
                    />`;
    };

    get isBackgroundImage() {
        return this._isBackgroundImage;
    }

    get color() {
        return this.stats.strokeColor;
    }

    get customLineEnd(): lineEndCalcFunction | undefined {
        return this._customLineEnd.value;
    }

    get density() {
        return this._density;
    }

    get direction() {
        return this._direction;
    }

    get gap() {
        return this._gap;
    }

    get isReusingLastPattern() {
        return this._isReusingLastPattern.isReusingLastPattern;
    }

    get maxNumberOfLines(): number | undefined {
        return this._maxNumberOfLines;
    }

    get patternType() {
        return this._patternType;
    }

    // @ts-ignore
    get size(): number {
        if (this._size.isPercentage) {
            return this.round(this._size.value / 100, 10000);
        } else {
            return this._size.value;
        }
    }

    set isBackgroundImage(isBackgroundImage: boolean) {
        this._isBackgroundImage = isBackgroundImage;
    }

    set color(color: string) {
        this.stats.strokeColor = color;
    }

    set customLineEnd(customLineFunction: lineEndCalcFunction | undefined) {
        this._customLineEnd.value = customLineFunction;
    }

    set density(density: keyof typeof this.DENSITY_VALUES) {
        this.stats.oneProb = this.DENSITY_VALUES[density];
        this.stats.zeroProb = 100 - this.stats.oneProb;
        this._density = density;
    }

    set direction(direction: DIRECTION_VALUES) {
        // Horizontal directions travel along width and stack along height
        // Vertical directions travel along height and stack along width
        this.stats.directionReference =
            direction === "LEFT" || direction === "RIGHT"
                ? "offsetWidth"
                : "offsetHeight";
        this.stats.sizeReference =
            direction === "LEFT" || direction === "RIGHT"
                ? "offsetHeight"
                : "offsetWidth";

        this._direction = direction;
    }

    set gap(gap: number) {
        this._gap = Math.max(gap, 0);
    }

    set isReusingLastPattern(isReusingLastPattern: boolean) {
        if (
            isReusingLastPattern &&
            this._isReusingLastPattern.lastBinaryPatron.length === 0
        ) {
            this._isReusingLastPattern.isCreatingPatron = true;
        }
        this._isReusingLastPattern.isReusingLastPattern = isReusingLastPattern;
    }

    set maxNumberOfLines(maxNumberOfLines: number | boolean | undefined) {
        if (
            maxNumberOfLines === undefined ||
            maxNumberOfLines === false ||
            maxNumberOfLines === null
        ) {
            this._maxNumberOfLines = undefined;
        } else {
            this._maxNumberOfLines = Math.max(0, Math.floor(Number(maxNumberOfLines)));
        }
    }

    set patternType(patternType: PATRON_TYPE_VALUES) {
        this.hasBorder = patternType !== "butt";
        this._patternType = patternType;
    }

    set size(size: SIZE_INPUT) {
        if (size in this.SIZE_VALUES) {
            this._size.isPercentage = true;
            this._size.value =
                this.SIZE_VALUES[size as keyof typeof this.SIZE_VALUES];
        } else {
            const str = String(size).trim();
            if (str.endsWith("%")) {
                this._size.isPercentage = true;
                this._size.value = Math.max(0.1, parseFloat(str) || 1);
            } else {
                this._size.isPercentage = false;
                this._size.value = Math.max(1, parseFloat(str) || 1);
            }
        }
    }
}