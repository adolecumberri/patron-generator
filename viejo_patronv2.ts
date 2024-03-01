
// const DENSITY = {
//     LOW: 'low',
//     MEDIUM: 'medium',
//     HIGH: 'high'
// } as const;

// const DIRECTION = {
//     HORIZONTAL: 'horizontal',
//     VERTICAL: 'vertical'
// } as const;

// const PATRON_TYPE = {
//     ROUND: 'round',
//     SQUARED: 'squared',
//     BUTT: 'butt'
// } as const;

// const SIZE = {
//     S: 'S',
//     M: 'M',
//     L: 'L',
// } as const;

// type DensityType = typeof DENSITY[keyof typeof DENSITY];
// type DirectionType = typeof DIRECTION[keyof typeof DIRECTION];
// type PatronType = typeof PATRON_TYPE[keyof typeof PATRON_TYPE];
// type SizeType = typeof SIZE[keyof typeof SIZE];

const SIZE_PERCENTAGE = {
    S: 2.5,
    M: 5.2,
    L: 7.5,
} as {[x in keyof typeof SIZE]: number}; 

const DENSITY_PERCENTAGE = {
    HIGH: 2.5,
    MEDIUM: 5.2,
    LOW: 7.5,
} as {[x in keyof typeof DENSITY]: number}; 

 const DEFAULT_CONFIG2 = {
    borderGap: false,
    density: DENSITY.HIGH,
    direction: DIRECTION.HORIZONTAL,
    patronType: PATRON_TYPE.ROUND,
    size: SIZE.M,
    oneProb: Number(0.15),
    strokeWeight: Number(8),
} as const;

class PatronGen {
    private borderGap: boolean = DEFAULT_CONFIG.borderGap;
    private density: DensityType = DEFAULT_CONFIG.density;
    private direction: DirectionType = DEFAULT_CONFIG.direction;
    private patronType: PatronType = DEFAULT_CONFIG.patronType;
    private size: SizeType = DEFAULT_CONFIG.size;

    private stats = {
        originalOneProb : DEFAULT_CONFIG.oneProb,
        probOne : DEFAULT_CONFIG.oneProb,
        probZero : 0.85,
        minZeros : 3,
        strokeWeight : DEFAULT_CONFIG.strokeWeight,
        lineWeight: 8,
        lineGap : 8,
        lineColor : '#f8a100',
        numberOfDots : 80,
        numberOfLines : 10,
        lineY : DEFAULT_CONFIG.strokeWeight / 2,
        lineX : DEFAULT_CONFIG.strokeWeight / 2,
        line : new Array<number>(),
        lastLine : new Array<number>(),
        lines : new Array<number[]>(),
    } 

    constructor({
        borderGap = false,
        density = DENSITY.HIGH,
        direction = DIRECTION.HORIZONTAL,
        patronType = PATRON_TYPE.ROUND,
        size = SIZE.M
    }: Partial<{
        borderGap?: boolean;
        density?: DensityType;
        direction?: DirectionType;
        patronType?: PatronType;
        size?: SizeType;
    }> = {}) {
        this.borderGap = borderGap;
        this.density = density;
        this.direction = direction;
        this.patronType = patronType;
        this.size = size;
    }

    private getProb = (max = 0, min = 0) => Math.random() * max + min;

    addDataToScreen = (container: HTMLElement) => {
        let data = `
        <div id="data-wrapper">
            <span id='data-container'>
                <span>prob One: ${this.stats.probOne}    </span>
                <span>prob Zero: ${this.stats.probZero}   </span>
                </br>
                <span>line Gap: ${this.stats.lineGap}px  </span>
                <span>stroke Weight: ${this.stats.strokeWeight}px  </span>
                <span>line Weight:  ${this.stats.lineWeight}px </span>
                </br>
                <span>number Of Dots: ${this.stats.numberOfDots}  </span>
                <span>number Of Lines: ${this.stats.numberOfLines}  </span>
            </span>
            <span id='data-container'>
                <span> borderGap: ${this.borderGap} </span>    
                <span> density: ${this.density} </span>    
                <span> direction: ${this.direction} </span>    
                <span> patronType: ${this.patronType} </span>    
                <span> size: ${this.size} </span>           
            </span>
        </div>
        `;
        container.innerHTML = '';
        container.innerHTML += data;
    
    };

    controlLine = () => {
        //
        let newLinePredefinition: number[] = []
        let count = 0 //Ej 14
    
        this.stats.lastLine.forEach((v, i) => {
            //rule 1: if 1(void) there is in the i,i-1 and i+1 a 0(dot)
            if (v === 1) {
                newLinePredefinition[i] = 0;
                if (i - 1 >= 0 && newLinePredefinition[i - 1] === undefined) {
                    newLinePredefinition[i - 1] = 0;
                    count++;
                }
                if (i + 1 < this.stats.lastLine.length && newLinePredefinition[i + 1] === undefined) {
                    newLinePredefinition[i + 1] = 0;
                    count++;
                }
                //Strong paint -- can be removed.
                if (i - 2 >= 0 && newLinePredefinition[i - 2] === undefined) {
                    newLinePredefinition[i - 2] = 0;
                    count++;
                }
                if (i + 2 < this.stats.lastLine.length && newLinePredefinition[i + 2] === undefined) {
                    newLinePredefinition[i + 2] = 0;
                    count++;
                }
    
            }
        })
    
        let remainingSpaces = this.stats.numberOfDots - count
        this.stats.probOne = Math.round (((this.stats.numberOfDots * this.stats.originalOneProb) / remainingSpaces * 100))/100
        this.stats.probZero = Math.round( (1 - this.stats.probOne) * 100 ) / 100
    
        return newLinePredefinition
    };

    createPatron = (element: HTMLElement) => {
       //TODO¨: remove this
        let svgSize = this.stats.numberOfLines * (this.stats.lineWeight) + (this.stats.numberOfLines - 1) * this.stats.lineGap;

        this.loadInfo(element);
        

        let finalSVG = `<svg 
        version="1.1" 
        id="Layer_1" 
        xmlns="http://www.w3.org/2000/svg" 
        xml:space="preserve" 
        height="${element.offsetHeight}px" 
        width="${element.offsetWidth}px">
        `
    
        for (let i = 0; i < this.stats.numberOfLines; i++) {
            let patron = this.createRoundSVGPatron() //genera un patron basado en la linea
            finalSVG += this.createRoundSVGLine(patron, i + 1)
            this.stats.lastLine = this.stats.line //saved last line
            this.stats.lines.push(this.stats.line) //stored line created
            this.stats.line = [] //line reseted
            this.stats.line = this.controlLine()
        }
    
        finalSVG += '</svg>'
    
        let encoded = window.btoa(finalSVG);
        element.style.content = ``;
        // element.style.content =  `url('data:image/svg+xml;base64,${encoded}')`;
        element.innerHTML += finalSVG
    };

    createRoundSVGLine = (patron: any, i: number) => {

        let strokeDasharray = ''
    
        patron.forEach((value: any, i: any) => {
            strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
        })
    
        let round = i % 2 ? 'square' : 'round'
    
        let newSvg = `<line 
                    x1="${this.stats.lineX}" 
                    y1="${this.stats.lineY}" 
                    x2="${this.stats.strokeWeight * this.stats.numberOfDots + this.stats.strokeWeight / 2}" 
                    y2="${this.stats.lineY}" 
                    stroke="${this.stats.lineColor}"
                    stroke-width="${this.stats.lineWeight}px"
                    stroke-dasharray="${strokeDasharray}"
                    stroke-linecap="round"
                />`
    
        this.stats.lineY += this.stats.lineWeight + this.stats.lineGap
        // finalSVG += newSvg
        return newSvg
    };

    createLine = () => {
        this.stats.line[0] = 0;

        for (let i = 1; i < this.stats.numberOfDots; i++) {
            if (this.stats.line[i] === undefined) {
                this.stats.line[i] = this.getDot();
            }
        }
    }

    createRoundSVGPatron = () => {
        this.createLine()
    
        let oldValue = this.stats.line[0]; //siempre es 0
        let newValue = this.stats.line[1];
    
        //cuando va sola === 1
        let displayingZero = true;
        let consecutiveDisplay = 0;
        let solution: number[] = [];
    
        const setValue = (index: number) => {
            let newVal = consecutiveDisplay === 0 ? 0 : this.stats.strokeWeight;
    
            if (consecutiveDisplay === 0) {
                newVal = 0;
            } else {
                newVal = this.stats.strokeWeight / 2;
                solution[index - 1] = 0;
            }
    
    
            return newVal;
        }
    
        const setVoid = (index: number) => {
            let newVal = 0
    
            if (consecutiveDisplay === 0) {
                newVal = this.stats.strokeWeight * 2
            } else {
                newVal = this.stats.strokeWeight
                solution[index - 1] = this.stats.strokeWeight + this.stats.strokeWeight / 2
            }
    
            return newVal
        }
    
    
        solution.push(setValue(0))
    
        let currentIndex = 1
    
        //EMPIEZA EN 0(pintar)
        for (let i = currentIndex; i < this.stats.line.length; i++) {
            newValue = this.stats.line[i]
    
            if (newValue === oldValue) {
                consecutiveDisplay++
                solution[currentIndex - 1] += this.stats.strokeWeight //strokeWeight es el width 
            } else {
                //cambio
                displayingZero = !displayingZero
                consecutiveDisplay = 0
                oldValue = newValue
                currentIndex++
                if (newValue === 1) {//vacio
                    solution.push(setVoid(i))
                } else {//relleno
                    solution.push(setValue(i))
                }
            }
            console.log(consecutiveDisplay)
        }
    
        return solution
    }

    getBorderGap = () => this.borderGap;

    getConfig = () => ({
        borderGap: this.borderGap,
        density: this.density,
        direction: this.direction,
        patronType: this.patronType,
        size: this.size
    });

    getDensity = () => this.density;

    getDirection = () => this.direction;

    //if lower than probOne 1, else 0
    getDot = () => Number(this.getProb(1) <= this.stats.probOne);

    getPatronType = () => this.patronType;

    getSize = () => this.size;

    loadInfo = (element: HTMLElement) => {
    //dependiendo del tamaño, cambia el stroke weight y por lo tanto el numberOfDots que entran en el elemento.
    //depende tambien si directin es horizontal o vertical para calcular numberOfDots por el width o el height

        this.stats.numberOfDots = this.direction === "horizontal" ? 
            Math.round(element.offsetWidth / SIZE_PERCENTAGE[this.size])
            : Math.round(element.offsetHeight / SIZE_PERCENTAGE[this.size]);

            // teniendo DENSITY_PERCENTAGE como referencia, recalcular cuantas lineas (numberOfLines) tiene
            // que haber para que el patron sea de la densidad deseada
            // asume que el strokeWeight varia dependiendo del size
        this.stats.numberOfLines = this.direction === "horizontal" ?
    }

    setBorderGap = (borderGap: boolean) => this.borderGap = borderGap;

    setConfig = ({
        borderGap = false,
        density = DENSITY.HIGH,
        direction = DIRECTION.HORIZONTAL,
        patronType = PATRON_TYPE.ROUND,
        size = SIZE.M
    }: Partial<{
        borderGap?: boolean;
        density?: DensityType;
        direction?: DirectionType;
        patronType?: PatronType;
        size?: SizeType;
    }> = {}) => {
        this.borderGap = borderGap;
        this.density = density;
        this.direction = direction;
        this.patronType = patronType;
        this.size = size;
    }

    setDensity = (density: DensityType) => {
        this.density = density;
    };

    setDirection = (direction: DirectionType) => this.direction = direction;

    setPatronType = (patronType: PatronType) => this.patronType = patronType;

    setSize = (size: SizeType) => {this.size = size};

    updateDensityStats = () => {

    }

    
}



// let originalOneProb = 0.15;
// let probOne = originalOneProb;
// let probZero = 0.85;
// let minZeros = 3;
// let strokeWeight = 8;
// let lineGap = strokeWeight;
// let lineColor = '#f8a100';
// let lineWeight = strokeWeight;
// let numberOfDots = 80;
// let numberOfLines = 10;
// //px en Y desplazados
// let lineY = strokeWeight / 2;
// let lineX = strokeWeight / 2;
// let line: number[] = [];
// let lastLine: number[]; //las line used
// let lines = []; //all lines

// let svgSize = numberOfLines * (lineWeight) + (numberOfLines - 1) * lineGap;

// let container = document.getElementById('container');
// let helperContainer = document.getElementById('helper-container');

// let containerToDisplay = document.getElementById('container-to-display');
// let helperX = document.getElementById('helper-x');
// let helperY = document.getElementById('helper-y');


// let getProb = (max = 0, min = 0) => Math.random() * max + min

// //if lower than probOne 1, else 0
// let getDot = () => Number(getProb(1) >= probZero)

// let createLine = () => {
//     line[0] = 0
//     for (let i = 1; i < numberOfDots; i++) {
//         if (line[i] === undefined) {
//             line[i] = getDot()
//         }
//     }
// }

// let createSVGPatron = () => {
//     createLine()

//     let oldValue = line[0]
//     let newValue = line[1]

//     let solution = [strokeWeight]
//     let currentIndex = 1

//     //EMPIEZA EN 0(pintar)
//     for (let i = currentIndex; i < line.length; i++) {
//         newValue = line[i]

//         if (newValue === oldValue) {
//             solution[currentIndex - 1] += strokeWeight //strokeWeight es el width 
//         } else {
//             oldValue = newValue
//             currentIndex++
//             solution.push(strokeWeight)
//         }
//     }

//     return solution
// }

// let createRoundSVGPatron = () => {
//     createLine()

//     let oldValue = line[0] //siempre es 0
//     let newValue = line[1]

//     //cuando va sola === 1
//     let displayingZero = true
//     let consecutiveDisplay = 0
//     let solution: number[] = []

//     function setValue(index: number) {
//         let newVal = consecutiveDisplay === 0 ? 0 : strokeWeight

//         if (consecutiveDisplay === 0) {
//             newVal = 0
//         } else {
//             newVal = strokeWeight / 2
//             solution[index - 1] = 0
//         }


//         return newVal
//     }

//     function setVoid(index: number) {
//         let newVal = 0

//         if (consecutiveDisplay === 0) {
//             newVal = strokeWeight * 2
//         } else {
//             newVal = strokeWeight
//             solution[index - 1] = strokeWeight + strokeWeight / 2
//         }

//         return newVal
//     }


//     solution.push(setValue(0))

//     let currentIndex = 1

//     //EMPIEZA EN 0(pintar)
//     for (let i = currentIndex; i < line.length; i++) {
//         newValue = line[i]

//         if (newValue === oldValue) {
//             consecutiveDisplay++
//             solution[currentIndex - 1] += strokeWeight //strokeWeight es el width 
//         } else {
//             //cambio
//             displayingZero = !displayingZero
//             consecutiveDisplay = 0
//             oldValue = newValue
//             currentIndex++
//             if (newValue === 1) {//vacio
//                 solution.push(setVoid(i))
//             } else {//relleno
//                 solution.push(setValue(i))
//             }
//         }
//         console.log(consecutiveDisplay)
//     }

//     return solution
// }

// let createSVGLine = (patron: any) => {

//     let strokeDasharray = ''

//     patron.forEach((value: any, i: number) => {
//         strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
//     })


//     let newSvg = `<line 
//                 x1="${lineX - strokeWeight / 2}" 
//                 y1="${lineY}" 
//                 x2="${strokeWeight * numberOfDots + strokeWeight / 2}" 
//                 y2="${lineY}" 
//                 stroke="${lineColor}"
//                 stroke-width="${lineWeight}px"
//                 stroke-dasharray="${strokeDasharray}"
//                 stroke-linecap="butt"
//             />`

//     lineY += lineWeight + lineGap
//     // finalSVG += newSvg
//     return newSvg
// };

// let createRoundSVGLine = (patron: any, i: number) => {

//     let strokeDasharray = ''

//     patron.forEach((value: any, i: any) => {
//         strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
//     })

//     let round = i % 2 ? 'square' : 'round'

//     let newSvg = `<line 
//                 x1="${lineX}" 
//                 y1="${lineY}" 
//                 x2="${strokeWeight * numberOfDots + strokeWeight / 2}" 
//                 y2="${lineY}" 
//                 stroke="${lineColor}"
//                 stroke-width="${lineWeight}px"
//                 stroke-dasharray="${strokeDasharray}"
//                 stroke-linecap="round"
//             />`

//     lineY += lineWeight + lineGap
//     // finalSVG += newSvg
//     return newSvg
// };

// let controlLine = () => {
//     //
//     let newLinePredefinition: number[] = []
//     let count = 0 //Ej 14

//     lastLine.forEach((v, i) => {
//         //rule 1: if 1(void) there is in the i,i-1 and i+1 a 0(dot)
//         if (v === 1) {
//             newLinePredefinition[i] = 0;
//             if (i - 1 >= 0 && newLinePredefinition[i - 1] === undefined) {
//                 newLinePredefinition[i - 1] = 0;
//                 count++;
//             }
//             if (i + 1 < lastLine.length && newLinePredefinition[i + 1] === undefined) {
//                 newLinePredefinition[i + 1] = 0;
//                 count++;
//             }
//             //Strong paint -- can be removed.
//             if (i - 2 >= 0 && newLinePredefinition[i - 2] === undefined) {
//                 newLinePredefinition[i - 2] = 0;
//                 count++;
//             }
//             if (i + 2 < lastLine.length && newLinePredefinition[i + 2] === undefined) {
//                 newLinePredefinition[i + 2] = 0;
//                 count++;
//             }

//         }
//     })

//     let remainingSpaces = numberOfDots - count
//     probOne = (numberOfDots * originalOneProb) / remainingSpaces
//     probZero = 1 - probOne

//     return newLinePredefinition
// };

// let createRoundSquare = (type = 'round') => {

//     let finalSVG = `<svg height="${svgSize}px" width="${(strokeWeight * numberOfDots) + strokeWeight}">`

//     for (let i = 0; i < numberOfLines; i++) {
//         let patron = createRoundSVGPatron() //genera un patron basado en la linea
//         finalSVG += createRoundSVGLine(patron, i + 1)
//         lastLine = line //saved last line
//         lines.push(line) //stored line created
//         line = [] //line reseted
//         line = controlLine()
//     }

//     finalSVG += '</svg>'

//     // container.innerHTML += finalSVG
// };

// let createButt = () => {

//     let finalSVG = `<svg height="${svgSize}px" width="${(strokeWeight * numberOfDots)}">`

//     for (let i = 0; i < numberOfLines; i++) {
//         let patron = createSVGPatron() //genera un patron basado en la linea
//         // finalSVG += createSVGLine(patron, i + 1)
//         finalSVG += createSVGLine(patron)
//         lastLine = line //saved last line
//         lines.push(line) //stored line created
//         line = [] //line reseted
//         line = controlLine()
//     }

//     finalSVG += '</svg>'

//     // container.innerHTML += finalSVG
// };


// let createButtInBackground = () => {

//     // container.style.

    

//     let finalSVG = `<svg 
//     version="1.1" 
//     id="Layer_1" 
//     xmlns="http://www.w3.org/2000/svg" 
//     style="enable-background:new 0 0 ${(strokeWeight * numberOfDots)} ${svgSize}" 
//     xml:space="preserve" 
//     height="${svgSize}px" 
//     width="${(strokeWeight * numberOfDots)}"
//     >`

//     for (let i = 0; i < numberOfLines; i++) {
//         let patron = createSVGPatron() //genera un patron basado en la linea
//         // finalSVG += createSVGLine(patron, i + 1)
//         finalSVG += createSVGLine(patron)
//         lastLine = line //saved last line
//         lines.push(line) //stored line created
//         line = [] //line reseted
//         line = controlLine()
//     }
//     finalSVG += '</svg>'

//     // background: url(https://s3-us-west-2.amazonaws.com/s.cdpn.io/3/rip.svg) bottom center;

//     let encoded = window.btoa(finalSVG);
//     document.body.style.content = `url('data:image/svg+xml;base64,${encoded}')`;

//     // container.innerHTML += finalSVG
// };

// console.log({line});
// let p = new PatronGen();
// let form = document.getElementById('form');
// let helperContainer = document.getElementById('helper-container');
// let containerToDisplay = document.getElementById('container-to-display');

// form!.addEventListener('input', (event) => {
//     const target = event.target as HTMLButtonElement;

//     const DICCTIONARY = {
//         'density': ()=> p.setDensity(target.value as DensityType),
//         'direction': () => p.setDirection(target.value as DirectionType),
//         'patronType': () => p.setPatronType(target.value as PatronType),
//         'size': () => p.setSize(target.value as SizeType)
//     } as const;

//     DICCTIONARY[target.name as keyof typeof DICCTIONARY](); 
    // p.loadInfo(containerToDisplay as HTMLElement);
//     p.addDataToScreen(helperContainer!);
//     // p.createPatron(containerToDisplay as HTMLElement );

// });

function setUp2() {
    p.addDataToScreen(helperContainer!);
    p.createPatron(containerToDisplay as HTMLElement );

    document.getElementById(DEFAULT_CONFIG.density)!.setAttribute('checked', 'true');
    document.getElementById(DEFAULT_CONFIG.direction)!.setAttribute('checked', 'true');
    document.getElementById(DEFAULT_CONFIG.patronType)!.setAttribute('checked', 'true');
    document.getElementById(DEFAULT_CONFIG.size)!.setAttribute('checked', 'true');

}

setUp();