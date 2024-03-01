

const DENSITY = {
    LOW: 50,
    MEDIUM: 65,
    HIGH: 85,
} as const;

const DIRECTION = {
    HORIZONTAL: 'HORIZONTAL',
    VERTICAL: 'VERTICAL',
} as const;

const PATRON_TYPE = {
    BUTT: "BUTT",
    ROUND: 'ROUND',
    SQUARED: "SQUARED"
} as const;

const SIZE = {
    S: 5,
    M: 10,
    L: 20,
} as const;

const GAP = {
    NONE: 0,
    S: 0,
    M: 1,
    L: 2,
} as const;





const DEFAULT_CONFIG:
{
    borderGap: boolean,
    density: keyof typeof DENSITY,
    direction: keyof typeof DIRECTION,
    patronType: keyof typeof PATRON_TYPE,
    size: keyof typeof SIZE,
    oneProb: number,
    strokeWeight: number,
} = {
    borderGap: false,
    density: 'MEDIUM',
    direction: DIRECTION.HORIZONTAL,
    patronType: PATRON_TYPE.ROUND,
    size: "M",
    oneProb: Number(0.15),
    strokeWeight: Number(8),
};

class Patron {
    _density: keyof typeof DENSITY = DEFAULT_CONFIG.density;
    _direction:  keyof typeof DIRECTION = DEFAULT_CONFIG.direction;
    _patronType: keyof typeof PATRON_TYPE = DEFAULT_CONFIG.patronType;
    _size: keyof typeof SIZE = DEFAULT_CONFIG.size;
    
    stats: {
        zeroProb: number;
        oneProb: number;
        numberOfDots: number;
        directionReference: 'offsetHeight' | 'offsetWidth';
        dotSize: number;
        strokeColor: string;
        lineGap: number;
    } = {
        zeroProb: 0, 
        oneProb: 0,
        numberOfDots: 0,
        directionReference: 'offsetHeight',
        dotSize: 0,
        strokeColor: '#f8a100',
        lineGap: 0,
    };

    currentLineBinary: number[] = [0];
    currentLineProcessed: number[] = [];
    strokeDasharray: string = '';
    nextLineY: number = 0;

    constructor(config: { 
        density: keyof typeof DENSITY, 
        direction: keyof typeof DIRECTION,
        patronType: keyof typeof PATRON_TYPE,
        size: keyof typeof SIZE,
    }) {
        this.density = config.density;
        this.direction = config.direction;
        this.patronType = config.patronType;
        this.size = config.size;
        
    }


    createPatron = (container: HTMLElement) => {
        container.innerHTML = '';
        this.currentLineBinary = [0];
        this.currentLineProcessed = [];
        this.strokeDasharray = '';
        this.nextLineY = 0;
        /*
            heigh
            width
        */
            
        let finalSVG = `<svg 
            version="1.1" 
            id="Layer_1" 
            xmlns="http://www.w3.org/2000/svg" 
            xml:space="preserve" 
            height="${container.offsetHeight}px" 
            width="${container.offsetWidth}px"
        >`;
        console.log(this.stats.directionReference);

        //how many point will a line have
        console.warn("aaaa",SIZE[this.size])
        this.stats.dotSize = Math.round(
            (container[this.stats.directionReference] * (SIZE[this.size] / 100) ) *10
            ) /10;
            
        this.stats.numberOfDots = Math.round( (container[this.stats.directionReference] / this.stats.dotSize ) * 10) / 10; 
        this.stats.lineGap = this.stats.dotSize;
        this.nextLineY = this.stats.dotSize;

        // Linea LÓGICA. solo array de 1 y 0
        this.createLine();
        this.createSVGPatron();
        console.log("HOASDASPOFJSORIAASDASDSDWJEPOI", this._direction)
        if(this._direction === DIRECTION.HORIZONTAL) {
            finalSVG += this.transformBinaryLineeToSVG(
                0,
                this.nextLineY,
                container.offsetWidth,
                this.nextLineY
            );
        } else {
            finalSVG += this.transformBinaryLineeToSVG(
                this.nextLineY,
                0,
                this.nextLineY,
                container.offsetHeight
            );
        }
       

        //closing svg
        finalSVG += '</svg>'

        let encoded = window.btoa(finalSVG);
        // element.style.content =  `url('data:image/svg+xml;base64,${encoded}')`;
        container.innerHTML += finalSVG

    }

    createSVGPatron = () => {

        let oldValue = this.currentLineBinary[0]; //siempre es 0
        let newValue = this.currentLineBinary[1];

        //the first zero has to be added to the solution
        let solution: number[] = [this.stats.dotSize];

        
        // index paralelo para la solucion.
        let currentIndex = 1;
        for (let i = currentIndex; i < this.currentLineBinary.length; i++) {
            newValue = this.currentLineBinary[i];

            //same value Ej: 0,0 o 1,1
            if(newValue !== oldValue) { 
                oldValue = newValue;
                currentIndex++;

                solution[currentIndex - 1] = this.stats.dotSize; 
            } else {
                solution[currentIndex - 1] += this.stats.dotSize;
            
            }
        }
        this.currentLineProcessed = solution;
       
    }

    createLine = () => {
        this.currentLineBinary = [];
        this.currentLineBinary[0] = 1;
        
        for (let i = 1; i < this.stats.numberOfDots; i++) {
            if (this.currentLineBinary[i] === undefined) {
                this.currentLineBinary[i] = this.getDot();
            }
        }
    }

    transformBinaryLineeToSVG = (x1: number, y1: number, x2: number, y2: number) => {
        this.strokeDasharray = '';

        this.currentLineProcessed.forEach((value, i) => {
            this.strokeDasharray += `${value && this.stats.dotSize}${i !== this.currentLineProcessed.length - 1 ? ' ' : ''}`
        });

        let newSvgLine = `<line 
                    background-color="#eaeaea"
                    x1="${x1}" 
                    y1="${y1}" 
                    x2="${x2}" 
                    y2="${y2}" 
                    stroke="${this.stats.strokeColor}"
                    stroke-width="${this.stats.dotSize}px"
                    stroke-dasharray="${this.currentLineProcessed}"
                    stroke-linecap="butt"
                    />`;

        // this.nextLineY += this.stats.dotSize + this.stats.lineGap;

        return newSvgLine
    }

    getDot = () => Number( Math.random() * 100 <= this.stats.oneProb);

    get density() {
        return this._density;
    }
    get direction() {
        return this._direction;
    }
    get patronType() {
        return this._patronType;
    }
    get size() {
        return this._size;
    }


    set density(density:  keyof typeof DENSITY) { 
        this.stats.oneProb = DENSITY[density];
        this.stats.zeroProb = 100 - this.stats.oneProb;
        
        this._density = density;
    }
    set direction(direction: keyof typeof  DIRECTION) {
        // direccion horizontal, usa height de referencia
        // direccion vertical usa width de referencia
        this.stats.directionReference = direction === DIRECTION.HORIZONTAL 
        ? 'offsetWidth' 
        : 'offsetHeight';

        this._direction = direction;
    }
    set patronType(patronType:  keyof typeof PATRON_TYPE ) {
        this._patronType = patronType;
    }
    set size(size: keyof typeof SIZE) {

        this._size = size;
    }

    displayInfoInConsole = () => {
        // console.clear();
        console.table({
            density: this.density,
            direction: this.direction,
            patronType: this.patronType,
            size: this.size,
            prob1: this.stats.oneProb,
            prob0: this.stats.zeroProb,
            numberOfDots: this.stats.numberOfDots,
            dotSize: this.stats.dotSize,	
            directionReference: this.stats.directionReference,
            currentLineBinary: this.currentLineBinary.toString(),
            strokeDasharray: this.strokeDasharray,
            currentLineProcessed: this.currentLineProcessed.toString(),

        });
    }

}



let p = new Patron({
    density: DEFAULT_CONFIG.density,
    direction: DEFAULT_CONFIG.direction,
    patronType: DEFAULT_CONFIG.patronType,
    size: DEFAULT_CONFIG.size,
});
let form = document.getElementById('form') as HTMLFormElement;
let containerToDisplay = document.getElementById('container-to-display');
let helperX = document.getElementById('helper-x');
let helperY = document.getElementById('helper-y');

form.addEventListener('change', (event) => {
    const target = event.target as HTMLButtonElement;

    const DICCTIONARY = {
        'density': ()=> p.density = target.value as keyof typeof DENSITY,
        'direction': () => p.direction = target.value as keyof typeof DIRECTION,
        'patronType': () => p.patronType = target.value as keyof typeof PATRON_TYPE,
        'size': () => p.size = target.value as keyof typeof SIZE,
    } as const;

    DICCTIONARY[target.name as keyof typeof DICCTIONARY](); 

    p.createPatron(containerToDisplay as HTMLElement);
    // p.displayInfoInConsole();
});

function setUp() {

    document.getElementById("medium")!.setAttribute('checked', 'true');
    document.getElementById(DEFAULT_CONFIG.direction)!.setAttribute('checked', 'true');
    document.getElementById(DEFAULT_CONFIG.patronType)!.setAttribute('checked', 'true');
    document.getElementById("M")!.setAttribute('checked', 'true');
    
    p.createPatron(containerToDisplay as HTMLElement);
    p.displayInfoInConsole();
    helperX!.innerText = containerToDisplay!.offsetWidth.toString();
    helperY!.innerText = containerToDisplay!.offsetHeight.toString();
}

setUp();