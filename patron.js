
let originalOneProb = 0.15
let probOne = originalOneProb
let probZero = 0.85

let minZeros = 3

let strokeWeight = 8
let lineGap = strokeWeight
let lineColor = '#f8a100'
let lineWeight = strokeWeight
let numberOfDots = 60
let numberOfLines = 10
//px en Y desplazados
let lineY = lineWeight / 2;
let lineX = 0;
let line = []

let lastLine; //las line used

let lines = [] //all lines


let getProb = (max, min = 0) => Math.random() * max + min

//if lower than probOne 1, else 0
let getDot = () => Number(getProb(1) >= probZero)

let createLine = () => {
    line[0] = 0
    for (let i = 1; i < numberOfDots; i++) {
        if (line[i] === undefined) {
            line[i] = getDot()
        }
    }
}

let createSVGPatron = () => {
    createLine()

    let oldValue = line[0]
    let newValue = line[1]

    let solution = [strokeWeight]
    let currentIndex = 1

    //EMPIEZA EN 1
    for (let i = currentIndex; i < line.length; i++) {
        newValue = line[i]

        if (newValue === oldValue) {
            solution[currentIndex - 1] += strokeWeight //strokeWeight es el width 
        } else {
            oldValue = newValue
            currentIndex++
            solution.push(strokeWeight)
        }
    }

    return solution
}

let createSVGLine = (patron) => {
    let strokeDasharray = ''

    patron.forEach((value, i) => {
        strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
    })

    let newSvg = `<line 
                x1="${lineX}" 
                y1="${lineY}" 
                x2="${strokeWeight * numberOfDots}" 
                y2="${lineY}" 
                stroke="${lineColor}"
                stroke-width="${lineWeight}px"
                stroke-dasharray="${strokeDasharray}"
            />`

    lineY += lineWeight + lineGap
    // finalSVG += newSvg
    return newSvg
}

let controlLine = () => {
    //
    let newLinePredefinition = []
    let count = 0 //Ej 14

    lastLine.forEach((v, i) => {
        //rule 1: if 1(void) there is in the i,i-1 and i+1 a 0(dot)
        if (v === 1) {
            newLinePredefinition[i] = 0;
            if(i - 1 >= 0 && newLinePredefinition[i - 1] === undefined) {
                newLinePredefinition[i - 1] = 0;
                count++;
            }
            if(i + 1 < lastLine.length && newLinePredefinition[i + 1] === undefined) {
                newLinePredefinition[i + 1] = 0;
                count++;
            } 
            //Strong paint -- can be removed.
            if(i - 2 >= 0 && newLinePredefinition[i - 2] === undefined) {
                newLinePredefinition[i - 2] = 0;
                count++;
            } 
            if(i + 2 < lastLine.length && newLinePredefinition[i + 2] === undefined){
                newLinePredefinition[i + 2] = 0; 
                count++;
            }

            // console.log(`at position ${i} line has a 1(${line[i]}. Now newLinePrefedinition has 0 at value ${i - 1}, ${i}, ${i + 1})`)
        }
    })

 
    //forEach no recorre valores vacios. PERO length cuenta el ultimo indice como lenght.
    //Ejemplo: 40 ceros pero el ultimo es posicion 55, por lo que valores hay 40 pero length es 55
    // newLinePredefinition.forEach( v => count++)

let expectedOnes = numberOfDots * probOne //Ej 9
let remainingSpaces = numberOfDots - count
let lastProbZero = probZero
let lastProbOne = probOne
probOne = (numberOfDots * originalOneProb) / remainingSpaces
probZero = 1 - probOne

if(probOne >= 1) debugger

console.log(`
new probOne: ${probOne}.
new probZero: ${probZero}
`, {numberOfDots, remainingSpaces, count})
    return newLinePredefinition
}

let svgSize = numberOfLines * (lineWeight) + (numberOfLines - 1) * lineGap

let finalSVG = `<svg height="${svgSize}px" width="${strokeWeight * numberOfDots}">`

for (let i = 0; i < numberOfLines; i++) {

    let patron = createSVGPatron() //genera un patron basado en la linea
    // line = [] // borra la linea
    finalSVG += createSVGLine(patron)
    // console.log({ line })
    lastLine = line //saved last line
    lines.push(line) //stored line created
    line = [] //line reseted
    line = controlLine()

}
finalSVG += '</svg>'

container.innerHTML += finalSVG

// ctx.drawImage(svg,0,0,canvas.width, canvas.height)