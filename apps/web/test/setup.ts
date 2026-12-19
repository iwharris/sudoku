import '@testing-library/jest-dom/jest-globals';

// jsdom has no modal dialogs. This covers opening and closing, not focus or Escape.
HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
};
HTMLDialogElement.prototype.close = function () {
    this.open = false;
};
