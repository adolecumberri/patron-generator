

const DENSITY = {
    VERY_LOW: 35,
    LOW: 50,
    MEDIUM: 65,
    HIGH: 85,
    VERY_HIGH: 95,
} as const; // this is a % that represents the probability of a 1 in the array (a dot)

const DIRECTION = {
    TOP: "TOP",
    BOTTOM: "BOTTOM",
    RIGHT: "RIGHT",
    LEFT: "LEFT",
} as const;

const PATRON_TYPE = {
    butt: "butt",
    round: "round",
    square: "square",
} as const;

const SIZE = {
    XS: 3,
    S: 4,
    M: 6,
    L: 9,
    XL: 12,
    XXL: 15,
} as const; //this is a % of the container size

const GAP = {
    NONE: 0,
    S: 0,
    M: 1,
    L: 2,
} as const;

const DEFAULT_CONFIG: {
    borderGap: boolean;
    density: keyof typeof DENSITY;
    direction: keyof typeof DIRECTION;
    patronType: keyof typeof PATRON_TYPE;
    size: keyof typeof SIZE | `${number}px` | `${number}%`;
    oneProb: number;
    reuseLastPatron: boolean;
    customLineEnd: number | string;
    lineEndVariation: number;
} = {
    borderGap: false,
    density: "MEDIUM",
    direction: DIRECTION.RIGHT,
    patronType: PATRON_TYPE.round,
    size: "M",
    oneProb: Number(0.15),
    reuseLastPatron: true,
    customLineEnd: -1,
    lineEndVariation: 0,
};

class Patron {
    private _density: keyof typeof DENSITY = "MEDIUM";
    private _direction: keyof typeof DIRECTION = "RIGHT";
    private _patronType: (typeof PATRON_TYPE)[keyof typeof PATRON_TYPE] = "round";
    private _size: {value: number, isPercentage: boolean} = {
        value: 4,
        isPercentage: false,
    };

    private _customLineEnd: {value: number, isPercentage: boolean, variation: number, lastUsedRange: number[][]} = {
        value: -1,
        isPercentage: false,
        variation: 0,
        lastUsedRange: [[]],
    };

    stats: {
        zeroProb: number;
        oneProb: number;
        numberOfDots: number;
        directionReference: "offsetHeight" | "offsetWidth";
        sizeReference: "offsetHeight" | "offsetWidth";
        dotSize: number;
        strokeColor: string;
        lineGap: number;
    } = {
        zeroProb: 0,
        oneProb: 0,
        numberOfDots: 0,
        directionReference: "offsetHeight",
        sizeReference: "offsetWidth",
        dotSize: 0,
        strokeColor: "#f8a100",
        lineGap: 0,
    };

    currentLineBinary: number[] = [];
    strokeDasharray: number[] = [];
    nextLineY: number = 0;
    hasBorder: boolean = false;

    _reuseLastPatron: { creatingPatron: boolean, reuseLastPatron: boolean, lastBinaryPatron: number[][]} = {
        creatingPatron: false,
        reuseLastPatron: false,
        lastBinaryPatron: [[]]
    }


    constructor(config: Partial< typeof DEFAULT_CONFIG> = DEFAULT_CONFIG) {
        this.density = config.density || DEFAULT_CONFIG.density;
        this.direction = config.direction || DEFAULT_CONFIG.direction;
        this.patronType = config.patronType || DEFAULT_CONFIG.patronType;
        this.size = config.size || DEFAULT_CONFIG.size;
        this.reuseLastPatron = config.reuseLastPatron || DEFAULT_CONFIG.reuseLastPatron;
        this.customLineEnd = config.customLineEnd || DEFAULT_CONFIG.customLineEnd;
        this.lineEndVariation = config.lineEndVariation || DEFAULT_CONFIG.lineEndVariation;
    }

    createPatron = (container: HTMLElement) => {
        container.innerHTML = "";
        this.nextLineY = 0;
        let svgLines = "";

        //how many point will a line have
        this.stats.numberOfDots =   this.round(container[this.stats.directionReference] / this.size);
        this.stats.dotSize = this._size.isPercentage ? this.round(container[this.stats.directionReference] * this.size) : this.size;
        this.stats.lineGap = this.stats.dotSize;
       
        let maxPatronSize = container[this.stats.sizeReference]; //width o Height
        let currentPatronSize = this.stats.dotSize;
        let marginGap = 0;

        // check if should or not have a gap to center the patron
        let overFlowX = false;
        let testPatronSize = currentPatronSize;
        while (!overFlowX) {
            if ((testPatronSize + this.stats.dotSize + this.stats.lineGap) >= maxPatronSize) {
                marginGap = this.round((maxPatronSize - testPatronSize) / 2);
                overFlowX = true;
            } else {
                testPatronSize += this.stats.dotSize + this.stats.lineGap;
            }
        }

        this.nextLineY = this.round(this.stats.dotSize / 2) + marginGap;
        overFlowX = false;
        for (let i = 0; maxPatronSize > currentPatronSize  && !overFlowX ; i++) {
            this.currentLineBinary = [];
            this.strokeDasharray = [];

            if(this.reuseLastPatron && !this._reuseLastPatron.creatingPatron ) {
                this.restoreLastPatron(i);
                if(!this.currentLineBinary) break; // if undefined,there was a "wrong" behavior.
            } else {
                this.createLine(i);
            }

            if (this.hasBorder) {
                this.createSVGPatronWithBorder();
            } else {
                this.createSVGPatronWithoutBorder();
            }

            if( this._direction === DIRECTION.TOP ){
                svgLines += this.transformBinaryLineeToSVG(
                    this.nextLineY,
                    this.getRange(container[this.stats.directionReference], i),
                    this.nextLineY,
                    0,
                );
            } else if (this.direction === DIRECTION.BOTTOM) {
                svgLines += this.transformBinaryLineeToSVG(
                    this.nextLineY,
                    0,
                    this.nextLineY,
                    this.getRange(container[this.stats.directionReference], i),
                );
            } else if (this._direction === DIRECTION.RIGHT) {
                svgLines += this.transformBinaryLineeToSVG(
                    0,
                    this.nextLineY,
                    this.getRange(container[this.stats.directionReference], i),
                    this.nextLineY
                );
            } else if (this._direction === DIRECTION.LEFT) {
                svgLines += this.transformBinaryLineeToSVG(
                    this.getRange(container[this.stats.directionReference], i),
                    this.nextLineY,
                    0,
                    this.nextLineY
                );
            } 

            if ((currentPatronSize + this.stats.dotSize + this.stats.lineGap) >= maxPatronSize) {
                marginGap = this.round((maxPatronSize - currentPatronSize) / 2);
                overFlowX = true;
            } else {
                currentPatronSize += this.stats.dotSize + this.stats.lineGap;
                //update nextLineY
                this.nextLineY += this.round(this.stats.dotSize + this.stats.lineGap);
            }
        }

        this._reuseLastPatron.creatingPatron = false; //Stop creating patron. (if it´s on true it resets.)

        let finalSVG = this.direction === DIRECTION.LEFT || this.direction === DIRECTION.RIGHT ? `<svg 
            version="1.1" 
            id="Layer_1" 
            xmlns="http://www.w3.org/2000/svg" 
            xml:space="preserve" 
            height="${currentPatronSize + marginGap*2}px" 
            width="${container.offsetWidth}px"
        >` : 
        `<svg 
            version="1.1" 
            id="Layer_1" 
            xmlns="http://www.w3.org/2000/svg" 
            xml:space="preserve" 
            height="${container.offsetHeight}px" 
            width="${currentPatronSize + marginGap*2}px"
        >`;
        //added lines
        finalSVG += svgLines;
        //closing svg
        finalSVG += "</svg>";

        let encoded = window.btoa(finalSVG);
        // element.style.content =  `url('data:image/svg+xml;base64,${encoded}')`;
        container.innerHTML += finalSVG;
    };

    createSVGPatron = () => {
        let oldValue;
        let newValue = this.currentLineBinary[0];
        let solution: number[] = [];
        let currentIndex = 0;

        //default Values:
        if (!this.hasBorder && this.currentLineBinary[0] === 0) {
            solution.push(0);
            solution.push(this.stats.dotSize);
            currentIndex++
        }

        if (!this.hasBorder && this.currentLineBinary[0] === 1) {
            solution.push(this.stats.dotSize);
        }

        if (this.hasBorder) {
            solution.push(this.stats.dotSize / 2);
        }

        for (let i = 0; i < this.currentLineBinary.length; i++) {
            oldValue = newValue;
            newValue = this.currentLineBinary[i];

            //if the array starts at 0, the solution has to have a 0(value) at position 0(index).

            if (newValue === oldValue) {
                solution[currentIndex] += this.stats.dotSize;
            } else {
                //IN THIS CASE, ARE THERE 2 CORRECTIONS, THE FIRST AND THE LAST
                // A LONELY ONE CAN BE CORRECTE 2 TIMES.

                solution.push(this.stats.dotSize);
                //avanzo el index
                currentIndex++;

                if (this.hasBorder && oldValue === 1) {
                    // [1, 0] situation
                    // previous value correction
                    solution[currentIndex - 1] -= this.stats.dotSize / 2;
                    solution[currentIndex] += this.stats.dotSize / 2;
                }

                if (this.hasBorder && newValue === 1) {
                    // [0,1] situation
                    // current value correction
                    solution[currentIndex - 1] += this.stats.dotSize / 2;
                    solution[currentIndex] -= this.stats.dotSize / 2;
                }
            }
        }
        this.strokeDasharray = solution;
    };

    createSVGPatronWithBorder = () => {
        let oldValue;
        if(!this.currentLineBinary) {
         console.log(this.currentLineBinary)
        }
        let newValue = this.currentLineBinary[0];
        let solution: number[] = [];
        let currentIndex = 0;

        
        //border factor correction.
        solution.push(0);

        for (let i = 0; i < this.currentLineBinary.length; i++) {
            oldValue = newValue;
            newValue = this.currentLineBinary[i];

            if (newValue === oldValue) {
                solution[currentIndex] += this.stats.dotSize;
            } else {
                solution.push(this.stats.dotSize);
                currentIndex++;

                if (oldValue === 1) {
                    // [1, 0] situation: previous value correction
                    solution[currentIndex - 1] -= this.stats.dotSize / 2;
                    solution[currentIndex] += this.stats.dotSize / 2;
                }

                if (newValue === 1) {
                    // [0,1] situation: current value correction
                    solution[currentIndex - 1] += this.stats.dotSize / 2;
                    solution[currentIndex] -= this.stats.dotSize / 2;
                }
            }
        }

        solution = solution.map(v => this.round(v));

        this.strokeDasharray = solution;
    }

    createSVGPatronWithoutBorder = () => {
        let oldValue;
        let newValue = this.currentLineBinary[0];
        let solution: number[] = [];
        let currentIndex = 0;

        // CORRECTION FOR THE FIRST VALUE
        if (this.currentLineBinary[0] === 0) {
            solution.push(0);
            solution.push(this.stats.dotSize);
            currentIndex++
        } else {
            solution.push(this.stats.dotSize);
        }

        for (let i = 0; i < this.currentLineBinary.length; i++) {
            oldValue = newValue;
            newValue = this.currentLineBinary[i];

            if (newValue === oldValue) {
                solution[currentIndex] += this.stats.dotSize;
            } else {
                solution.push(this.stats.dotSize);
                currentIndex++;
            }
        }

        solution = solution.map(v => this.round(v));

        this.strokeDasharray = solution;
    }

    createLine = (i: number) => {
        this.currentLineBinary = [];

        for (let i = 0; i < this.stats.numberOfDots; i++) {
            if (i === 0 && this.hasBorder) {
                this.currentLineBinary[i] = 1;
                continue;
            }
            if (this.currentLineBinary[i] === undefined) {
                this.currentLineBinary[i] = this.getDot();
            }
        }

        if(this._reuseLastPatron.creatingPatron) this._reuseLastPatron.lastBinaryPatron[i] = this.currentLineBinary;
    };

    transformBinaryLineeToSVG = (
        x1: number,
        y1: number,
        x2: number,
        y2: number
    ) => {

        let newSvgLine = `<line 
                    background-color="#eaeaea"
                    x1="${x1}" 
                    y1="${y1}" 
                    x2="${x2}" 
                    y2="${y2}" 
                    stroke="${this.stats.strokeColor}"
                    stroke-width="${this.stats.dotSize}px"
                    stroke-dasharray="${this.strokeDasharray}"
                    stroke-linecap="${this.patronType}"
                    />`;

        // this.nextLineY += this.stats.dotSize + this.stats.lineGap;

        return newSvgLine;
    };

    getDot = () => Number(Math.random() * 100 <= this.stats.oneProb);

    get density() {
        return this._density;
    }
    get direction() {
        return this._direction;
    }

    get customLineEnd(): number {
        return this._customLineEnd.value;
    }

    get lineEndVariation(): number {
        return this._customLineEnd.variation;
    }

    get patronType() {
        return this._patronType;
    }
    get size(): number {
        if(this._size.isPercentage) {
            return this.round(this._size.value / 100);
        } else {
            return this._size.value;
        }
    }

    get reuseLastPatron() {
        return this._reuseLastPatron.reuseLastPatron;
    }

    set density(density: keyof typeof DENSITY) {
        this.stats.oneProb = DENSITY[density];
        this.stats.zeroProb = 100 - this.stats.oneProb;

        this._density = density;
    }
    set direction(direction: keyof typeof DIRECTION) {
        // direccion horizontal, usa width de referencia
        // direccion vertical usa height de referencia
        this.stats.directionReference =
            direction === DIRECTION.LEFT || direction === DIRECTION.RIGHT ? "offsetWidth" : "offsetHeight";
        // 
        this.stats.sizeReference =
        direction === DIRECTION.LEFT || direction === DIRECTION.RIGHT ? "offsetHeight" : "offsetWidth";

        this._direction = direction;
    }

    set lineEndVariation(variation: number) {
        this._customLineEnd.variation = variation;
    }

    set customLineEnd(customLineEnd: number | string) {
        if(typeof customLineEnd === 'number') {
            this._customLineEnd.value = customLineEnd;
            this._customLineEnd.isPercentage = false;
        } else if(customLineEnd.endsWith('%')) {
            this._customLineEnd.isPercentage = true;
            this._customLineEnd.value = parseFloat(customLineEnd);
        } else {
            console.log('entro por defecto')
            //default. gets value but is not a percentge
            this._customLineEnd.value = parseFloat(customLineEnd);
            this._customLineEnd.isPercentage = false;
        }
    }

    set patronType(patronType: (typeof PATRON_TYPE)[keyof typeof PATRON_TYPE]) {
        this.hasBorder = patronType !== "butt";
        this._patronType = patronType;
    }

    set size(size: keyof typeof SIZE | `${number}px` | `${number}%`) {
        if(size in SIZE){
            this._size.value = SIZE[size as keyof typeof SIZE];
        } else {
            if (size.endsWith('%')) {
                this._size.isPercentage = true;
            }
    
            this._size.value= parseFloat(size);
        }   

    }

    set reuseLastPatron(reuseLastPatron: boolean) {
        if(reuseLastPatron){
            //flag to save next patron
            this._reuseLastPatron.creatingPatron = true;
        }
        this._reuseLastPatron.reuseLastPatron = reuseLastPatron;
    }

    /**
     * gives a random range between minRange and MaxRangew based on the percentage of the container.
     * OR fixed if _isRangePercentage is false.
     */
    getRange = (referenceSize: number, i:number) => {

        if(this._customLineEnd.value === -1 && this._reuseLastPatron)

        if(this._customLineEnd.value === -1) return referenceSize;


        let value = this._customLineEnd.isPercentage ? 
        this.round(referenceSize * this._customLineEnd.value / 100)
        :  this._customLineEnd.value;
        
        let min = Math.max(value - this._customLineEnd.variation, 0);
        let max = Math.min(value + this._customLineEnd.variation, referenceSize);

        return Math.random() * (max - min) + min;
    }

    resetRange = () => {
        this._customLineEnd = {
            value: -1,
            isPercentage: false,
            variation: 0,
            lastUsedRange: [[]],
        }
    }

    displayInfoInConsole = () => {
        // console.clear();
        console.table({
            density: this.density,
            direction: this.direction,
            patronType: this.patronType,
            directionReference: this.stats.directionReference,
            size: this.size,
            prob1: this.stats.oneProb,
            prob0: this.stats.zeroProb,
            numberOfDots: this.stats.numberOfDots,
            dotSize: this.stats.dotSize,
            currentLineBinary: this.currentLineBinary.toString(),
            strokeDasharray: this.strokeDasharray.toString(),
        });
    };

    restoreLastPatron = (i: number) => {
        this.currentLineBinary = this._reuseLastPatron.lastBinaryPatron[i];
    }

    private round = (num: number, base: number = 10) => Math.round(num * base) / base;

}

let p = new Patron({
    size: "4px",
    customLineEnd: "50%",
    lineEndVariation: 100,
});
let form = document.getElementById("form") as HTMLFormElement;
let containerToDisplay = document.getElementById("container-to-display");
let helperX = document.getElementById("helper-x");
let helperY = document.getElementById("helper-y");

form.addEventListener("change", (event) => {
    const target = event.target as HTMLButtonElement;

    const DICCTIONARY = {
        density: () => (p.density = target.value as keyof typeof DENSITY),
        direction: () => (p.direction = target.value as keyof typeof DIRECTION),
        patronType: () =>
        (p.patronType =
            target.value as (typeof PATRON_TYPE)[keyof typeof PATRON_TYPE]),
        size: () => (p.size = target.value as keyof typeof SIZE),
        range: () => {
           
        },
        save: () => (p.reuseLastPatron = (target as HTMLInputElement).checked),
    } as const;

    DICCTIONARY[target.name as keyof typeof DICCTIONARY]();

    p.createPatron(containerToDisplay as HTMLElement);
    // p.displayInfoInConsole();
});

function setUp() {
    document.getElementById(DEFAULT_CONFIG.density)!.setAttribute("checked", "true");
    document
        .getElementById(DEFAULT_CONFIG.direction)!
        .setAttribute("checked", "true");
    document
        .getElementById(DEFAULT_CONFIG.patronType)!
        .setAttribute("checked", "true");
    document.getElementById(DEFAULT_CONFIG.size)!.setAttribute("checked", "true");
    document.getElementById('save')!.setAttribute('checked', 'true');

    p.createPatron(containerToDisplay as HTMLElement);
    p.displayInfoInConsole();
    helperX!.innerText = containerToDisplay!.offsetWidth.toString();
    helperX!.style.width = containerToDisplay?.offsetWidth + "px";
    helperY!.innerText = containerToDisplay!.offsetHeight.toString();
    helperY!.style.height = containerToDisplay?.offsetHeight + "px";
}

setUp();
