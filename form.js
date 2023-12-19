"use strict";
let form = document.getElementById('form');
form.addEventListener('input', (event) => {
    const target = event.target;
    console.log({
        name: target.name,
        value: target.value,
    });
});
