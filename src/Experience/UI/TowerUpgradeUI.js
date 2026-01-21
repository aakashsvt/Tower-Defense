import { CSS2DObject } from 'three/examples/jsm/Addons.js'
import { DefenderLevelDataConfig } from '../../../static/Configs/DefenderLevelDataConfig'

export default class TowerUpgradeUI {
    constructor({
        title = 'Tower',
        stats = {
            damage: 20,
            range: 5,
            interval: '1.2s'
        },
        buttonText = 'Upgrade Tower',
        onClick = () => { }
    } = {}) {
        // root
        this.dom = document.createElement('div')
        this.dom.className = 'css2d-card'

        // close button
        const closeBtn = document.createElement('button')
        closeBtn.className = 'css2d-card-close'
        closeBtn.textContent = 'X'
        closeBtn.addEventListener('click', () => {
            this.setVisible(false)
        })

        // header
        const header = document.createElement('div')
        header.className = 'css2d-card-header'

        const titleEl = document.createElement('div')
        titleEl.className = 'css2d-card-title'
        titleEl.textContent = title

        header.appendChild(titleEl)

        // body
        const body = document.createElement('div')
        body.className = 'css2d-card-body'

        const createStatRow = (labelText, valueText) => {
            const row = document.createElement('div')
            row.className = 'stat'

            const label = document.createElement('span')
            label.textContent = labelText

            const colon = document.createElement('span')
            colon.textContent = ':'

            const value = document.createElement('span')
            value.className = 'value'
            value.textContent = valueText

            row.append(label, colon, value)
            return row
        }

        body.appendChild(createStatRow('Damage', stats.damage))
        body.appendChild(createStatRow('Range', stats.range))
        body.appendChild(createStatRow('Attack Interval', stats.interval))

        // upgrade button
        const upgradeBtn = document.createElement('button')
        upgradeBtn.className = 'css2d-card-upgrade'
        upgradeBtn.textContent = buttonText
        upgradeBtn.addEventListener('click', onClick)

        // assemble
        this.dom.appendChild(closeBtn)
        this.dom.appendChild(header)
        this.dom.appendChild(body)
        this.dom.appendChild(upgradeBtn)

        // css2d object
        this.object = new CSS2DObject(this.dom)
        this.object.position.set(0, 0, 0)
    }

    attachTo(mesh) {
        mesh.add(this.object)
    }

    setPosition(x, y, z) {
        this.object.position.set(x, y, z)
    }

    setVisible(value, defender) {
        this.object.visible = value
        if (this.dom) {
            this.dom.style.display = value ? 'block' : 'none'
        }

        if (value && defender) {
            this.updateStats(defender)
        }
    }

    updateStats(defender) {
        if (!defender || !defender.type) return

        const currentLevel = defender.level

        const config = DefenderLevelDataConfig[defender.type]
        if (!config) return

        const stats = config[currentLevel]
        if (!stats) return

        const body = this.dom.querySelector('.css2d-card-body')
        if (body) {
            body.innerHTML = ''
            Object.entries(stats).forEach(([key, value]) => {
                body.appendChild(this.createStatRow(key, value))
            })
        }

        const titleEl = this.dom.querySelector('.css2d-card-title')
        if (titleEl) {
            titleEl.textContent = `${defender.type.toUpperCase()} Lvl ${currentLevel}`
        }
    }

    createStatRow(labelText, valueText) {
        const row = document.createElement('div')
        row.className = 'stat'

        const label = document.createElement('span')
        // Capitalize the first letter of the label
        label.textContent = labelText.charAt(0).toUpperCase() + labelText.slice(1)

        const colon = document.createElement('span')
        colon.textContent = ':'

        const value = document.createElement('span')
        value.className = 'value'
        value.textContent = valueText

        row.append(label, colon, value)
        return row
    }

    destroy() {
        if (this.object?.parent) {
            this.object.parent.remove(this.object)
        }

        if (this.dom?.parentElement) {
            this.dom.parentElement.removeChild(this.dom)
        }

        if (this.dom) {
            this.dom.replaceWith(this.dom.cloneNode(false))
        }

        this.object = null
        this.dom = null
    }
}
