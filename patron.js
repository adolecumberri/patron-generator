
let canvas = document.getElementById("canvas"); //create canvas
let ctx = canvas.getContext("2d");

let cWidth = document.getElementById('c-width');
cWidth.innerHTML = canvas.offsetWidth;

let cHeight = document.getElementById('c-height');
cHeight.innerHTML = canvas.offsetHeight;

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

let lineLenght = 20
let line = []

let getProb = (max, min = 0) => Math.random() * max + min

//if lower than probOne 1, else 0
let getDot = ( )=> Number(getProb(1) <= probOne)

let createLine = () => {
    for(let i=0; i < lineLenght; i++){
        line.push(getDot())
    }
}

let createSVGPatron = (line) => {

    let oldValue = line[0]
    let newValue = line[1]

    let solution = [5]
    let currentIndex = 1

    //EMPIEZA EN 1
    for( let i = currentIndex; i < line.length; i++){
        newValue = line[i]

        if(newValue === oldValue){
            solution[currentIndex - 1] += 5 //5 es el width 
        }else{
            oldValue = newValue
            currentIndex++
            solution.push(5)
        }

    }
    
    return solution
}

let createSVG = (patron) => {
    //x1,y1 inicio
    //x2,y2 final
    // let svg = (<svg>
    // <line x1="0" y1="30" x2="500" y2="30" stroke-color="#000000" />
    // </svg>)

        // let newSvg = document.createElement('svg')
        // let svgLine = document.createElement('line')
        // svgLine.setAttribute('x', 0)
        // svgLine.setAttribute('y', 30)
        // svgLine.setAttribute('x2', 500)
        // svgLine.setAttribute('y2', 30)
        // svgLine.setAttribute('stroke-color', "#000000")
        
        <svg width="534" height="103">
	    		<line stroke-dasharray="5 10 15" x1="179" y1="62" x2="438" y2="62" style="stroke-width: 4px;"></line>
			</svg>
            
        container.appendChild(newSvg)
        
        newSvg.appendChild(svgLine)
    return newSvg
}

createLine()
console.log(line)
console.log(createSVGPatron(line))

let patron = createSVGPatron(line)

let svg = createSVG(patron)


// ctx.drawImage(svg,0,0,canvas.width, canvas.height)