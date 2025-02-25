"use strict";
let form = document.getElementById("form");
let helperX = document.getElementById("helper-x");
let helperY = document.getElementById("helper-y");
let containerToDisplay = document.getElementById("container-to-display");
let theIntervar = 1;
let theFunction = (arg) => 0.10 * arg.referenceSize * Math.sin((arg.i + theIntervar) / 6) + (arg.referenceSize / (9.5));
// for each i value, the return must be a lower % of reference size. cal the referenceSize using stats.numberOfDots and i to calculate the %
// let theFunction: lineEndCalcFunction = ({referenceSize, stats, i}) =>  referenceSize * (1 - (i / stats.numberOfLines))
let p = new Patron({
    density: "HIGH",
    direction: "BOTTOM",
    patternType: "butt",
    isReusingLastPattern: false,
    // customLineEnd: theFunction,
    size: "XS",
    gap: 1,
    color: "#f0a0a0",
});
console.log("containerToDisplay", containerToDisplay)
let intervalId = setInterval(() => {
    theIntervar++;
    // p.customLineEnd = (arg: any) => 0.10 * arg.referenceSize * Math.sin((arg.i + theIntervar)/ 6) + (arg.referenceSize / ((arg.i%5 * 0.2) +(2.5))) 
    try {
        p.createPatron(containerToDisplay);
    } catch {
        console.log("Error, lol")
        clearInterval(intervalId);
    }
    // if(theIntervar === 100) clearInterval(intervalId);
}, 150);
form.addEventListener("change", (event) => {
    const { value, checked, name } = event.target;
    const DICCTIONARY = {
        density: () => (p.density = value),
        direction: () => (p.direction = value),
        patronType: () => (p.patternType = value),
        size: () => (p.size = value),
        range: () => { },
        save: () => p.isReusingLastPattern = checked,
        bi: () => p.isBackgroundImage = checked,
    };
    DICCTIONARY[name]();
    p.createPatron(containerToDisplay);
    // p.displayInfoInConsole();
});
function setUp() {
    document.getElementById(p.density).setAttribute("checked", "true");
    document
        .getElementById(p.direction)
        .setAttribute("checked", "true");
    document
        .getElementById(p.patternType)
        .setAttribute("checked", "true");
    document.getElementById("L").setAttribute("checked", "true");
    p.createPatron(containerToDisplay);
    p.displayInfoInConsole();
    helperX.innerText = containerToDisplay.offsetWidth.toString();
    helperX.style.width = (containerToDisplay === null || containerToDisplay === void 0 ? void 0 : containerToDisplay.offsetWidth) + "px";
    helperY.innerText = containerToDisplay.offsetHeight.toString();
    helperY.style.height = (containerToDisplay === null || containerToDisplay === void 0 ? void 0 : containerToDisplay.offsetHeight) + "px";
}
// [10,100,1000,10000].forEach( (n) => {
//     console.time("n = " + n);
//     for (let i = 0; i < n; i++) {
//         p.createPatron(containerToDisplay as HTMLElement);
//     }
//     console.timeEnd("n = " + n);
// });
setUp();
