
let canvas = document.getElementById("canvas"); //create canvas
let ctx = canvas.getContext("2d");

let cWidth = document.getElementById('c-width');
cWidth.innerHTML = canvas.offsetWidth;
console.log(cWidth)
let cHeight = document.getElementById('c-height');
cHeight.innerHTML = canvas.offsetHeight;
console.log(cHeight)
let container = document.getElementById('container');

(function () {
    function resize() {
        cWidth.innerHTML = canvas.offsetWidth;
        cHeight.innerHTML = canvas.offsetHeight;
    }

    function debounce(func, time = 300) {
        var timer;
        return function (event) {
            if (timer) clearTimeout(timer);
            timer = setTimeout(func, time, event);
        };
    }

    window.onresize = debounce(resize);
    resize();

})();


let probOne = 0.5
let probZero = 0.5

let minZeros = 3

let lineWeight = 20
let numberOfDots = 20
let numberOfLines = 10
//px en Y desplazados
let lineY = lineWeight / 2;
let lineX = 0;
let line = []



let getProb = (max, min = 0) => Math.random() * max + min

//if lower than probOne 1, else 0
let getDot = () => Number(getProb(1) <= probOne)

let createLine = () => {
    line.push(0)
    for (let i = 1; i < numberOfDots; i++) {
        line.push(getDot())
    }
}

let createSVGPatron = (line) => {

    let oldValue = line[0]
    let newValue = line[1]

    let solution = [5]
    let currentIndex = 1

    //EMPIEZA EN 1
    for (let i = currentIndex; i < line.length; i++) {
        newValue = line[i]

        if (newValue === oldValue) {
            solution[currentIndex - 1] += 5 //5 es el width 
        } else {
            oldValue = newValue
            currentIndex++
            solution.push(5)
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

    console.log('sda ' + strokeDasharray)

    let  type = {
        x0:  - lineWeight / 2,
        x2: 300,
        strokeWidth: lineWeight,
        strokeColor: '#f8a100'
    }

    let newSvg = `<line 
                x1="${lineX}" 
                y1="${lineY}" 
                x2="${300 - lineX}" 
                y2="${lineY}" 
                stroke="${type.strokeColor}"
                stroke-width="${type.strokeWidth}px"
                stroke-dasharray="${strokeDasharray}"
                
            />`
    // style="width: ${lineWeight}px"
    // width="${lineWeight}px"
    lineY += lineWeight

    finalSVG += newSvg

    // newSvg.appendChild(svgLine)
    return newSvg
}



let finalSVG = `<svg height="${lineWeight * (numberOfLines + 0)}px" ${lineWeight * (numberOfLines + 0)}" >`
for (let i = 0; i < numberOfLines; i++) {
    createLine()
    let patron = createSVGPatron(line)
    line = []
    createSVGLine(patron)
}
finalSVG += '</svg>'

container.innerHTML += finalSVG

// ctx.drawImage(svg,0,0,canvas.width, canvas.height)