"use strict";

const imageInput = document.querySelector("#image-input");
const imageWorkspace = document.querySelector("#image-workspace");
const modelsSection = document.querySelector("#models-section");
const selectedPreview = document.querySelector("#selected-preview");
const selectedImage = document.querySelector("#selected-image");
const dialogImage = document.querySelector("#dialog-image");
const modelImages = [...document.querySelectorAll(".model-image")];
const fileName = document.querySelector("#file-name");
const imageSize = document.querySelector("#image-size");
const focusValue = document.querySelector("#focus-value");
const modelsFocusValue = document.querySelector("#models-focus-value");
const modelsGrid = document.querySelector("#models-grid");
const focusDialog = document.querySelector("#focus-dialog");
const focalStage = document.querySelector("#focal-stage");
const focalSquare = document.querySelector("#focal-square");
const draftFocusValue = document.querySelector("#draft-focus-value");
const editButton = document.querySelector("#edit-button");
const editAgainButton = document.querySelector("#edit-again-button");
const closeDialogButton = document.querySelector("#close-dialog-button");
const cancelButton = document.querySelector("#cancel-button");
const applyButton = document.querySelector("#apply-button");

let objectUrl = "";
let focalX = 50;
let focalY = 50;
let draftX = 50;
let draftY = 50;
let dragging = false;

function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
}

function positionText(x, y) {
    return `${Math.round(x)}% ${Math.round(y)}%`;
}

function setDraftPosition(x, y) {
    const stageRect = focalStage.getBoundingClientRect();
    const squareRect = focalSquare.getBoundingClientRect();

    if (!stageRect.width || !stageRect.height) {
        return;
    }

    const halfWidth = (squareRect.width / 2 / stageRect.width) * 100;
    const halfHeight = (squareRect.height / 2 / stageRect.height) * 100;

    draftX = clamp(x, halfWidth, 100 - halfWidth);
    draftY = clamp(y, halfHeight, 100 - halfHeight);

    focalStage.style.setProperty("--draft-x", `${draftX}%`);
    focalStage.style.setProperty("--draft-y", `${draftY}%`);
    draftFocusValue.textContent = positionText(draftX, draftY);
    focalSquare.setAttribute(
        "aria-label",
        `Área de foco em ${Math.round(draftX)}% na horizontal e ${Math.round(draftY)}% na vertical`
    );
}

function setPositionFromPointer(event) {
    const rect = focalStage.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setDraftPosition(x, y);
}

function openEditor() {
    if (!objectUrl) {
        return;
    }

    draftX = focalX;
    draftY = focalY;
    focusDialog.showModal();

    requestAnimationFrame(() => {
        setDraftPosition(draftX, draftY);
        focalSquare.focus();
    });
}

function closeEditor() {
    dragging = false;
    focusDialog.close();
}

function applyFocus() {
    focalX = draftX;
    focalY = draftY;

    const x = `${focalX}%`;
    const y = `${focalY}%`;
    const text = positionText(focalX, focalY);

    modelsGrid.style.setProperty("--focal-x", x);
    modelsGrid.style.setProperty("--focal-y", y);
    focusValue.textContent = text;
    modelsFocusValue.textContent = text;
    modelsSection.hidden = false;
    closeEditor();
    modelsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function loadImage(file) {
    if (!file || !file.type.startsWith("image/")) {
        return;
    }

    if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
    }

    objectUrl = URL.createObjectURL(file);
    focalX = 50;
    focalY = 50;
    draftX = 50;
    draftY = 50;

    selectedImage.src = objectUrl;
    dialogImage.src = objectUrl;
    modelImages.forEach((image) => {
        image.src = objectUrl;
    });

    modelsGrid.style.setProperty("--focal-x", "50%");
    modelsGrid.style.setProperty("--focal-y", "50%");
    fileName.textContent = file.name;
    focusValue.textContent = "50% 50%";
    modelsFocusValue.textContent = "50% 50%";
    imageWorkspace.hidden = false;
    modelsSection.hidden = true;

    selectedImage.addEventListener(
        "load",
        () => {
            imageSize.textContent =
                `${selectedImage.naturalWidth} × ${selectedImage.naturalHeight} px`;
        },
        { once: true }
    );

    imageWorkspace.scrollIntoView({ behavior: "smooth", block: "start" });
}

imageInput.addEventListener("change", (event) => {
    const [file] = event.target.files;
    loadImage(file);
    imageInput.value = "";
});

editButton.addEventListener("click", openEditor);
editAgainButton.addEventListener("click", openEditor);
selectedPreview.addEventListener("click", openEditor);
selectedPreview.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openEditor();
    }
});
closeDialogButton.addEventListener("click", closeEditor);
cancelButton.addEventListener("click", closeEditor);
applyButton.addEventListener("click", applyFocus);

focalStage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
        return;
    }

    dragging = true;
    focalStage.setPointerCapture(event.pointerId);
    setPositionFromPointer(event);
});

focalStage.addEventListener("pointermove", (event) => {
    if (dragging) {
        setPositionFromPointer(event);
    }
});

focalStage.addEventListener("pointerup", (event) => {
    dragging = false;

    if (focalStage.hasPointerCapture(event.pointerId)) {
        focalStage.releasePointerCapture(event.pointerId);
    }
});

focalStage.addEventListener("pointercancel", () => {
    dragging = false;
});

focalSquare.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 5 : 1;
    const directions = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
    };

    if (!directions[event.key]) {
        return;
    }

    event.preventDefault();
    const [x, y] = directions[event.key];
    setDraftPosition(draftX + x, draftY + y);
});

focusDialog.addEventListener("click", (event) => {
    if (event.target === focusDialog) {
        closeEditor();
    }
});

window.addEventListener("beforeunload", () => {
    if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
    }
});
