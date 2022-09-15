
// let originalOneProb = 0.15
// let probOne = originalOneProb
// let probZero = 0.85
// let minZeros = 3
// let strokeWeight = 8
// let lineGap = strokeWeight
// let lineColor = '#f8a100'
// let lineWeight = strokeWeight
// let numberOfDots = 60
// let numberOfLines = 10
// //px en Y desplazados
// let lineY = lineWeight / 2;
// let lineX = lineWeight / 2;
// let line = []
// let lastLine; //las line used
// let lines = [] //all lines

let originalOneProb = 0.5
let probOne = originalOneProb
let probZero = 0.5
let minZeros = 3
let strokeWeight = 20
let lineGap = strokeWeight
let lineColor = '#f8a100'
let lineWeight = strokeWeight
let numberOfDots = 10
let numberOfLines = 3
//px en Y desplazados
let lineY = strokeWeight / 2;
let lineX = strokeWeight / 2;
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
    // createLine()

    let oldValue = line[0]
    let newValue = line[1]

    let solution = [strokeWeight]
    let currentIndex = 1

    //EMPIEZA EN 0(pintar)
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

let createRoundSVGPatron = () => {
    // createLine()

    let oldValue = line[0] //siempre es 0
    let newValue = line[1]

    //cuando va sola === 1
    let displayingZero = true
    let consecutiveDisplay = 0
    let solution = []

    function setValue(index) {
        let newVal = consecutiveDisplay === 0 ? 0 : strokeWeight

        if (consecutiveDisplay === 0) {
            newVal = 0
        }else{
            newVal = strokeWeight/2
            solution[index - 1] = 0
        }
        

        return newVal
    }

    function setVoid(index) {
        let newVal = 0

        if (consecutiveDisplay === 0) {
            newVal = strokeWeight * 2
        } else {
            newVal = strokeWeight
            solution[index - 1] = strokeWeight + strokeWeight / 2
        }

        return newVal
    }


    solution.push(setValue(0))

    let currentIndex = 1

    //EMPIEZA EN 0(pintar)
    for (let i = currentIndex; i < line.length; i++) {
        newValue = line[i]

        if (newValue === oldValue) {
            consecutiveDisplay++
            solution[currentIndex - 1] += strokeWeight //strokeWeight es el width 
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

let createRoundSVGLine = (patron, i) => {

    let strokeDasharray = ''

    patron.forEach((value, i) => {
        strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
    })

    let round = i % 2 ? 'square' : 'round'

    console.log({ line, patron, strokeDasharray })
    let newSvg = `<line 
                x1="${lineX}" 
                y1="${lineY}" 
                x2="${strokeWeight * numberOfDots + strokeWeight / 2}" 
                y2="${lineY}" 
                stroke="${lineColor}"
                stroke-width="${lineWeight}px"
                stroke-dasharray="${strokeDasharray}"
                stroke-linecap=${round}
            />`

    lineY += lineWeight + lineGap
    // finalSVG += newSvg
    return newSvg
}

let createSVGLine = (patron) => {
    //props backup

    //     let originalOneProb = 0.15
    // let probOne = originalOneProb
    // let probZero = 0.85
    // let minZeros = 3
    // let strokeWeight = 8
    // let lineGap = strokeWeight
    // let lineColor = '#f8a100'
    // let lineWeight = strokeWeight
    // let numberOfDots = 60
    // let numberOfLines = 10
    // //px en Y desplazados
    // let lineY = lineWeight / 2;
    // let lineX = lineWeight / 2;
    // let line = []
    // let lastLine; //las line used
    // let lines = [] //all lines
    let strokeDasharray = ''

    patron.forEach((value, i) => {
        strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
    })


    let newSvg = `<line 
                x1="${lineX}" 
                y1="${lineY}" 
                x2="${strokeWeight * numberOfDots + strokeWeight / 2}" 
                y2="${lineY}" 
                stroke="${lineColor}"
                stroke-width="${lineWeight}px"
                stroke-dasharray="${strokeDasharray}"
                stroke-linecap="butt"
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
            if (i - 1 >= 0 && newLinePredefinition[i - 1] === undefined) {
                newLinePredefinition[i - 1] = 0;
                count++;
            }
            if (i + 1 < lastLine.length && newLinePredefinition[i + 1] === undefined) {
                newLinePredefinition[i + 1] = 0;
                count++;
            }
            //Strong paint -- can be removed.
            if (i - 2 >= 0 && newLinePredefinition[i - 2] === undefined) {
                newLinePredefinition[i - 2] = 0;
                count++;
            }
            if (i + 2 < lastLine.length && newLinePredefinition[i + 2] === undefined) {
                newLinePredefinition[i + 2] = 0;
                count++;
            }

        }
    })

    let remainingSpaces = numberOfDots - count
    probOne = (numberOfDots * originalOneProb) / remainingSpaces
    probZero = 1 - probOne

    return newLinePredefinition
}

let svgSize = numberOfLines * (lineWeight) + (numberOfLines - 1) * lineGap

let finalSVG = `<svg height="${svgSize}px" width="${strokeWeight * numberOfDots + strokeWeight}">`
//! El codigo original:
// for (let i = 0; i < numberOfLines; i++) {
//     let patron = createSVGPatron() //genera un patron basado en la linea
//     // line = [] // borra la linea
//     finalSVG += createRoundSVGLine(patron, i+1)
//     // console.log({ line })
//     lastLine = line //saved last line
//     lines.push(line) //stored line created
//     line = [] //line reseted
//     line = controlLine()

// }
line = [0, 1, 0, 0, 0, 1, 1, 0, 0, 1]
let patron = createSVGPatron()
let patron2 = createRoundSVGPatron()
finalSVG += createSVGLine(patron)
for (let i = 1; i < numberOfLines; i++) {
    //genera un patron basado en la linea
    // line = [] // borra la linea
    finalSVG += createRoundSVGLine(patron2, i + 1)
    // console.log({ line })
}
finalSVG += '</svg>'

container.innerHTML += '<span>[' + patron + ']</span>'
container.innerHTML += '<span>[' + patron2 + ']</span>'
container.innerHTML += '<span style="letter-spacing:4px">[' + line + ']</span>'
container.innerHTML += finalSVG
