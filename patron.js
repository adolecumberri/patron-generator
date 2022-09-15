
let probOne = 0.85
let probZero = 0.15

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


let getProb = (max, min = 0) => Math.random() * max + min

//if lower than probOne 1, else 0
let getDot = () => Number(getProb(1) <= probZero)

let createLine = () => {
    line.push(0)
    for (let i = 1; i < numberOfDots; i++) {
        line.push(getDot())
    }
}

let createSVGPatron = (line) => {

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

/**
 recibo patron y lo transformo en line.
 */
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

let svgSize = numberOfLines * (lineWeight) + (numberOfLines - 1) * lineGap

let finalSVG = `<svg height="${svgSize}px" width="${strokeWeight * numberOfDots}">`
for (let i = 0; i < numberOfLines; i++) {
    createLine()
    let patron = createSVGPatron(line)
    line = []
    finalSVG += createSVGLine(patron)
}
finalSVG += '</svg>'

container.innerHTML += finalSVG

// ctx.drawImage(svg,0,0,canvas.width, canvas.height)