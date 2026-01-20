import { CSS2DObject } from "three/examples/jsm/Addons.js"

export default class CSS2DCardUI {
    constructor({
        title = 'Card',
        buttonText = 'Click',
        onClick = () => console.log('Button clicked')
    } = {}) {
        this.dom = document.createElement('div')
        this.dom.className = 'css2d-card'

        const titleEl = document.createElement('div')
        titleEl.className = 'css2d-card-title'
        titleEl.textContent = title

        const button = document.createElement('button')
        button.className = 'css2d-card-button'
        button.textContent = buttonText
        button.addEventListener('click', onClick)

        this.dom.appendChild(titleEl)
        this.dom.appendChild(button)

        this.object = new CSS2DObject(this.dom)
        this.object.position.set(0, 1, 0)
        console.log('spawned')
    }
    
    attachTo(mesh) {
        mesh.add(this.object)
        // this.object.visible = false
    }

    setPosition(x, y, z) {
        this.object.position.set(x, y, z)
    }

    setVisible(value) {
        this.object.visible = value
    }
}
