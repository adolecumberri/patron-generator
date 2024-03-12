
type DIRECTION_VALUES = "TOP" | "BOTTOM" | "RIGHT" | "LEFT" ;

type PATRON_TYPE_VALUES = "butt" | "round" | "square";

class Patron {
    private DENSITY_VALUES = {
        VERY_LOW: 35,
        LOW: 50,
        MEDIUM: 65,
        HIGH: 85,
        VERY_HIGH: 95,
    } as const; // this is a % that represents the probability of a 1 in the array (a dot)
    
    private SIZE_VALUES = {
        XS: 3,
        S: 4,
        M: 6,
        L: 9,
        XL: 12,
        XXL: 15,
    } as const; //this is a % of the container size
    
    private _density: keyof typeof this.DENSITY_VALUES = "MEDIUM";
    private _direction: DIRECTION_VALUES = "RIGHT";
    private _patronType: PATRON_TYPE_VALUES = "round";
    private _size: {value: number, isPercentage: boolean} = {
        value: 4,
        isPercentage: false,
    };
    private _gap: number = 1;
    private _maxNumberOfLines: number | undefined = undefined;
    

    private _customLineEnd = {
        value: undefined as ((arg:{referenceSize: number, i: number, stats: Patron["stats"]}) => number) | undefined,
        lastUsedRange: [] as number[],
    };

    private stats = {
        zeroProb: 0,
        oneProb: 0,
        numberOfDots: 0,
        directionReference: "offsetHeight" as "offsetHeight" | "offsetWidth",
        sizeReference: "offsetWidth" as "offsetHeight" | "offsetWidth",
        dotSize: 0,
        strokeColor: "#f8a100",
        lineGap: 0,
    };

    private currentLineBinary: number[] = [];
    private strokeDasharray: number[] = [];
    private nextLineY: number = 0;
    private hasBorder: boolean = false;

    private _isReusingLastPatron: { isCreatingPatron: boolean, isReusingLastPatron: boolean, lastBinaryPatron: number[][]} = {
        isCreatingPatron: false,
        isReusingLastPatron: false,
        lastBinaryPatron: [[]]
    };

    private _track = {
        resizeObserver : null as ResizeObserver | null,
        element: null as HTMLElement | null,
    };

    constructor(config: Partial< Omit<Patron, "size" | "createPatron" | "displayInfoInConsole"> & {
        size:  `${number}%` | `${number}px` | "M" | "XS" | "S" | "L" | "XL" | "XXL"
    }>) {
        Object.assign(this, config);
    };

    createPatron = (container: HTMLElement) => {
        container.innerHTML = "";
        this.nextLineY = 0;
        let svgLines = "";

        //how many point will a line have
        this.stats.numberOfDots =   this.round(container[this.stats.directionReference] / this.size);
        this.stats.dotSize = this._size.isPercentage ? this.round(container[this.stats.directionReference] * this.size) : this.size;
        this.stats.lineGap = this.round(this.stats.dotSize * this.gap);
       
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
        for (let i = 0; maxPatronSize > currentPatronSize  && !overFlowX && !(i === this.maxNumberOfLines) ; i++) {
            this.currentLineBinary = [];
            this.strokeDasharray = [];

            if(this.isReusingLastPatron && !this._isReusingLastPatron.isCreatingPatron ) {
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

            let lineSize = this.createLineEnd({
                referenceSize: container[this.stats.directionReference],
                i,
                stats: this.stats,
            });

            if( this._direction === "TOP" ){
                svgLines += this.transformBinaryLineeToSVG(
                    this.nextLineY,
                    lineSize,
                    this.nextLineY,
                    container[this.stats.directionReference],
                );
            } else if (this.direction === "BOTTOM") {
                svgLines += this.transformBinaryLineeToSVG(
                    this.nextLineY,
                    0,
                    this.nextLineY,
                    lineSize,
                );
            } else if (this._direction === "RIGHT") {
                svgLines += this.transformBinaryLineeToSVG(
                    0,
                    this.nextLineY,
                    lineSize,
                    this.nextLineY
                );
            } else if (this._direction === "LEFT") {
                svgLines += this.transformBinaryLineeToSVG(
                    container[this.stats.directionReference],
                    this.nextLineY,
                    lineSize,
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

        this._isReusingLastPatron.isCreatingPatron = false; //Stop creating patron. (if it´s on true it resets.)

        let finalSVG = this.direction === "LEFT" || this.direction === "RIGHT" ? `<svg 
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

    private createSVGPatronWithBorder = () => {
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
    };

    private createSVGPatronWithoutBorder = () => {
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
    };

    private createLine = (i: number) => {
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

        if(this._isReusingLastPatron.isCreatingPatron) this._isReusingLastPatron.lastBinaryPatron[i] = this.currentLineBinary;
    };

    private createLineEnd = (
        {referenceSize, i, stats}: {referenceSize: number, i: number, stats: Patron["stats"]},
    ) => {
        let solution = referenceSize;

        if(this.customLineEnd) solution = this.customLineEnd({referenceSize, i, stats});

        if(this.isReusingLastPatron && this._isReusingLastPatron.isCreatingPatron) this._customLineEnd.lastUsedRange[i] = solution;
        if(this.isReusingLastPatron && !this._isReusingLastPatron.isCreatingPatron) solution = this._customLineEnd.lastUsedRange[i];

        return solution;
    };

    displayInfoInConsole = () => {
        // console.clear();
        console.table({
            density: this.density,
            direction: this.direction,
            patronType: this.patronType,
            size: this.size,
            oneProb: this.stats.oneProb,
            isReusingLastPatron: this.isReusingLastPatron,
            lineEndVariation: this._customLineEnd.lastUsedRange.length,
        });
    };

    private getDot = () => Number(Math.random() * 100 <= this.stats.oneProb);

    private restoreLastPatron = (i: number) => {
        this.currentLineBinary = this._isReusingLastPatron.lastBinaryPatron[i];
    };

    private round = (num: number, base: number = 10) => Math.round(num * base) / base;

    private transformBinaryLineeToSVG = (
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
    
    get color () {
        return this.stats.strokeColor;
    }

    get customLineEnd(): ((arg:{referenceSize: number, i: number, stats: Patron["stats"]}) => number) | undefined {
        return this._customLineEnd.value;
    };

    get density() {
        return this._density;
    };

    get direction() {
        return this._direction;
    };

    get gap() {
        return this._gap;
    };

    get isReusingLastPatron() {
        return this._isReusingLastPatron.isReusingLastPatron;
    };

    get maxNumberOfLines(): number | undefined {
        return this._maxNumberOfLines;
    };

    get patronType() {
        return this._patronType;
    };

    get size(): number {
        if(this._size.isPercentage) {
            return this.round(this._size.value / 100);
        } else {
            return this._size.value;
        }
    };

    get trackingElement() {
        return this._track.element;
    }

    set color(color: string) {
        this.stats.strokeColor = color;
    }

    set customLineEnd(customLineFunction: ((
        arg:{referenceSize: number, i: number, stats: Patron["stats"]}
    ) => number) | undefined) {
        this._customLineEnd.value = customLineFunction;
    };

    set density(density: keyof typeof this.DENSITY_VALUES) {
        this.stats.oneProb = this.DENSITY_VALUES[density];
        this.stats.zeroProb = 100 - this.stats.oneProb;

        this._density = density;
    };

    set direction(direction: DIRECTION_VALUES) {
        // direccion horizontal, usa width de referencia
        // direccion vertical usa height de referencia
        this.stats.directionReference =
            direction === "LEFT" || direction === "RIGHT" ? "offsetWidth" : "offsetHeight";
        // 
        this.stats.sizeReference =
        direction === "LEFT" || direction === "RIGHT" ? "offsetHeight" : "offsetWidth";

        this._direction = direction;
    };

    set gap(gap: number) {
        this._gap = Math.max(gap, 0);
    };
    
    set isReusingLastPatron(isReusingLastPatron: boolean) {
        if(isReusingLastPatron){
            //flag to save next patron
            this._isReusingLastPatron.isCreatingPatron = true;
        }
        this._isReusingLastPatron.isReusingLastPatron = isReusingLastPatron;
    };
    
    set maxNumberOfLines(maxNumberOfLines: number | boolean |undefined) {
        if(!maxNumberOfLines) {
            this._maxNumberOfLines = undefined;
        } else {
            this._maxNumberOfLines = Number(maxNumberOfLines);
        }
    };

    set patronType(patronType: PATRON_TYPE_VALUES) {
        this.hasBorder = patronType !== "butt";
        this._patronType = patronType;
    };

    set size(size: keyof typeof this.SIZE_VALUES | `${number}px` | `${number}%`) {
        if(size in this.SIZE_VALUES){
            this._size.value = this.SIZE_VALUES[size as keyof typeof this.SIZE_VALUES];
        } else {
            if (size.endsWith('%')) {
                this._size.isPercentage = true;
            }
    
            this._size.value= parseFloat(size);
        }   

    };

    set trackingElement(element: HTMLElement | null) {

        if(Boolean(element)) {
            const throttle = (f: Function, delay: number) => {
                let timer = 0;
                return (...args: any) => {
                    clearTimeout(timer);
                    timer = setTimeout(() => f.apply(this, args), delay);
                }
            }
            
            this._track.element = element;
            this._track.resizeObserver = new ResizeObserver(throttle(
                () => {
                    this.createPatron(element as HTMLElement);
                }, 50));

            this._track.resizeObserver.observe(element as HTMLElement);
        }else if(this._track.element) {
            this._track.resizeObserver?.disconnect();
            this._track.resizeObserver = null;
            this._track.element = null;
        }
    };

}

let form = document.getElementById("form") as HTMLFormElement;
let containerToDisplay = document.getElementById("container-to-display");
let helperX = document.getElementById("helper-x");
let helperY = document.getElementById("helper-y");

let theIntervar = 1;
let theFunction = (arg: any) => 0.10 * arg.referenceSize * Math.sin((arg.i + theIntervar)/ 6) + (arg.referenceSize / (2.5));

let p = new Patron({
    density: "MEDIUM",
    direction: "TOP",
    patronType: "butt",
    isReusingLastPatron: false,
    size: "S",
    customLineEnd: theFunction,
    gap: 1,
    trackingElement: containerToDisplay,
    color: "#f0a0a0",
    maxNumberOfLines: undefined,
});



let intervalId = setInterval(  () => {
    theIntervar++;
    p.customLineEnd = (arg: any) => 0.10 * arg.referenceSize * Math.sin((arg.i + theIntervar)/ 6) + (arg.referenceSize / ((arg.i%5 * 0.2) +(2.5))) 
    p.createPatron(containerToDisplay as HTMLElement);
    
    // if(theIntervar === 100) clearInterval(intervalId);
    
}, 150);





form.addEventListener("change", (event) => {
    const {value, checked, name} = (event.target as any);

    const DICCTIONARY = {
        density: () => (p.density = value),
        direction: () => (p.direction = value),
        patronType: () => (p.patronType = value),
        size: () => (p.size = value),
        range: () => {},
        save: () => p.isReusingLastPatron = checked,
    } as const;

    DICCTIONARY[name as keyof typeof DICCTIONARY]();

    p.createPatron(containerToDisplay as HTMLElement);
    // p.displayInfoInConsole();
});

function setUp() {
    document.getElementById("MEDIUM")!.setAttribute("checked", "true");
    document
        .getElementById("TOP")!
        .setAttribute("checked", "true");
    document
        .getElementById("butt")!
        .setAttribute("checked", "true");
    document.getElementById("S")!.setAttribute("checked", "true");

    p.createPatron(containerToDisplay as HTMLElement);
    p.displayInfoInConsole();
    helperX!.innerText = containerToDisplay!.offsetWidth.toString();
    helperX!.style.width = containerToDisplay?.offsetWidth + "px";
    helperY!.innerText = containerToDisplay!.offsetHeight.toString();
    helperY!.style.height = containerToDisplay?.offsetHeight + "px";
}


// [10,100,1000,10000].forEach( (n) => {
//     console.time("n = " + n);
//     for (let i = 0; i < n; i++) {
//         p.createPatron(containerToDisplay as HTMLElement);
//     }
//     console.timeEnd("n = " + n);
// });



setUp();
