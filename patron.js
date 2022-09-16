

function createPatron({
    probOne: probOneProp = 0.15,
    probZero: probZeroProp = 0.85,
    // dotWeight: dotWeightProp = 8,
    lineColor: lineColorProp = '#f8a100',
    numberOfDots: numberOfDotsProp = 10,
    numberOfLines: numberOfLinesProp = 10,
    type: typeProp = 'butt',
    container: containerProp,
    direction = 'left'
}) {

    //clausula de guarda.
    if (!containerProp) throw Error('Container needed')

    if (typeProp !== 'butt' && typeProp !== 'round' && typeProp !== 'round') throw Error("type must be typeof stroke-linecap")

    let container = containerProp
    let type = typeProp



    //probs
    let originalOneProb = probOneProp;
    let probOne = originalOneProb;
    let probZero = probZeroProp;

    let dotWeight = container.offsetHeight / numberOfLinesProp; //dot size. his height. this value goes to the stroke array.
    let lineGap = dotWeight; //gap between lines. 
    let lineWeight = dotWeight; //stroke weight

    let lineColor = lineColorProp;
    let numberOfDots = numberOfDotsProp;
    let numberOfLines = numberOfLinesProp;

    let lineY = dotWeight / 2; //px en Y desplazados
    let lineX = dotWeight / 2;
    let line = [];
    let lastLine; //las line backup

    console.log(dotWeight)
    let minZeros = 3; //!alert unused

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
        createLine() //regenero linea

        let oldValue = line[0]
        let newValue = line[1]

        let solution = [dotWeight] //first value.
        let currentIndex = 1 // not 0 because first value is already set

        //EMPIEZA EN 0(pintar)
        for (let i = currentIndex; i < line.length; i++) {
            newValue = line[i] //new value setted

            if (newValue === oldValue) {
                solution[currentIndex - 1] += dotWeight //dotWeight es el width 
            } else {
                oldValue = newValue
                currentIndex++
                solution.push(dotWeight) //new index to add values
            }
        }

        return solution
    }

    let createRoundSVGPatron = () => {
        createLine() //regenero linea

        let oldValue = line[0] //siempre es 0
        let newValue = line[1]

        //cuando va sola === 1
        let consecutiveDisplay = 0
        let solution = []

        function setValue(index) {
            let newVal = consecutiveDisplay === 0 ? 0 : dotWeight

            //primer valor tras cambiar
            if (consecutiveDisplay === 0) {
                newVal = 0
            } else {
                //sobreescribo el ultimo valor para corregir el gap
                newVal = dotWeight / 2
                solution[index - 1] = 0
            }

            return newVal
        }

        function setVoid(index) {
            let newVal = 0

            if (consecutiveDisplay === 0) {
                //primer valor tras cambiar entre 0 y 1
                newVal = dotWeight * 2
            } else {
                //sobreescribo el ultimo valor para adaptar el gap
                newVal = dotWeight
                solution[index - 1] = dotWeight + dotWeight / 2
            }

            return newVal
        }

        solution.push(setValue(0)) // 0 es index

        let currentIndex = 1
        for (let i = currentIndex; i < line.length; i++) {
            newValue = line[i]

            if (newValue === oldValue) {
                consecutiveDisplay++;
                solution[currentIndex - 1] += dotWeight; //dotWeight es el width 
            } else {
                //cambio
                consecutiveDisplay = 0;
                oldValue = newValue;
                currentIndex++; //solo meto index cuando cambio de valor. sino añado a la misma casilla
                if (newValue === 1) {//vacio
                    solution.push(setVoid(i));
                } else {//relleno
                    solution.push(setValue(i));
                }
            }
            console.log(consecutiveDisplay)
        }

        return solution
    }

    let createSVGLine = (patron) => {

        let strokeDasharray = ''

        patron.forEach((value, i) => {
            strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
        })

        let newSvg = `<line 
                    x1="${lineX - dotWeight / 2}" 
                    y1="${lineY}" 
                    x2="${dotWeight * numberOfDots + dotWeight / 2}" 
                    y2="${lineY}" 
                    stroke="${lineColor}"
                    stroke-width="${lineWeight}px"
                    stroke-dasharray="${strokeDasharray}"
                    stroke-linecap="butt"
                />`

        lineY += lineWeight + lineGap
        return newSvg
    }

    //type = round | square
    let createRoundSVGLine = (patron) => {

        let strokeDasharray = ''

        patron.forEach((value, i) => {
            strokeDasharray += `${value}${i === patron.length - 1 ? '' : ' '}`
        })

        console.log({ line, patron, strokeDasharray })
        let newSvg = `<line 
                x1="${lineX}" 
                y1="${lineY}" 
                x2="${dotWeight * numberOfDots + dotWeight / 2}" 
                y2="${lineY}" 
                stroke="${lineColor}"
                stroke-width="${lineWeight}px"
                stroke-dasharray="${strokeDasharray}"
                stroke-linecap="${type}"
            />`

        lineY += lineWeight + lineGap
        return newSvg
    }

    let controlLine = () => {
        let newLinePredefinition = []
        let count = 0

        lastLine.forEach((v, i) => {
            if (v === 1) { //just a obligation for next lines.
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
        //we must recalculate the probs. we have the spected amount of empty space and must recalculate
        //the probability knowing the remain spaces are less than the initial total.
        probOne = (numberOfDots * originalOneProb) / remainingSpaces //new prob.
        probZero = 1 - probOne

        return newLinePredefinition
    }

    function createRoundSquare() {
        let svgSize = numberOfLines * (lineWeight) + (numberOfLines - 1) * lineGap
        let svgWidth = (dotWeight * numberOfDots) + dotWeight

        let finalSVG = `<svg 
            xmlns="http://www.w3.org/2000/svg" 
            height="${svgSize}px" 
            width="${svgWidth}px"
        >`

        for (let i = 0; i < numberOfLines; i++) {
            let patron = createRoundSVGPatron() //genera un patron basado en la linea
            finalSVG += createRoundSVGLine(patron)
            lastLine = line //saved last line
            line = [] //line reseted
            line = controlLine()
        }

        finalSVG += '</svg>'

        let encoded = window.btoa(finalSVG);
        container.style.content = `url('data:image/svg+xml;base64,${encoded}')`;
    }

    function createButt() {
        let svgSize = numberOfLines * (lineWeight) + (numberOfLines - 1) * lineGap
        let svgWidth = (dotWeight * numberOfDots)
        let finalSVG = `<svg 
            xmlns="http://www.w3.org/2000/svg" 
            height="${svgSize}px" 
            width="${svgWidth}"
        >`

        for (let i = 0; i < numberOfLines; i++) {
            let patron = createSVGPatron() //genera un patron basado en la linea
            finalSVG += createSVGLine(patron, i + 1)
            lastLine = line //saved last line
            line = [] //line reseted
            line = controlLine()
        }

        finalSVG += '</svg>'

        let encoded = window.btoa(finalSVG);
        container.style.content = `url('data:image/svg+xml;base64,${encoded}')`;
    }

    if (type === 'butt') {
        createButt()
    } else {
        createRoundSquare(type)
    }

}


let body = document.body
let container = document.getElementById('container')

// createPatron({container: body})

createPatron({container: container.children[0]})
createPatron({container: container.children[1]})
createPatron({container: container.children[2]})
createPatron({container: container.children[3]})