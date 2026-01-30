import { CSS2DObject } from 'three/examples/jsm/Addons.js'
import { DefenderLevelDataConfig } from '../../../static/Configs/DefenderLevelDataConfig'
import Experience from '../Experience'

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
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter
        this.dom = document.createElement('div')
        this.dom.className = 'css2d-card'

        // close button
        const closeBtn = document.createElement('button')
        closeBtn.className = 'css2d-card-close'
        closeBtn.textContent = 'X'
        closeBtn.addEventListener('click', () => {
            this.eventEmitter.trigger('hideTowerVisuals', [this])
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

        // Initial stats render (using the method)
        this.dom.appendChild(closeBtn)
        this.dom.appendChild(header)
        this.dom.appendChild(body)
        
        // upgrade button
        const upgradeBtn = document.createElement('button')
        upgradeBtn.className = 'css2d-card-upgrade'
        upgradeBtn.textContent = buttonText
        upgradeBtn.addEventListener('click', onClick)
        this.dom.appendChild(upgradeBtn)

        // css2d object
        this.object = new CSS2DObject(this.dom)
        this.object.position.set(0, 0, 0)
        
        // Render initial stats if provided
        Object.entries(stats).forEach(([key, value]) => {
             body.appendChild(this.createStatRow(key, value))
        })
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

        const nextStats = config[currentLevel + 1]

        const body = this.dom.querySelector('.css2d-card-body')
        if (body) {
            body.innerHTML = ''
            Object.entries(stats).forEach(([key, value]) => {
                const nextValue = nextStats ? nextStats[key] : null
                body.appendChild(this.createStatRow(key, value, nextValue))
            })
        }

        const titleEl = this.dom.querySelector('.css2d-card-title')
        if (titleEl) {
            titleEl.textContent = `${defender.type.toUpperCase()} Level ${currentLevel}`
        }
    }

    createStatRow(labelText, valueText, nextValueText = null) {
        const row = document.createElement('div')
        row.className = 'stat'

        const label = document.createElement('span')
        label.textContent = labelText.charAt(0).toUpperCase() + labelText.slice(1)

        const container = document.createElement('div')
        container.style.display = 'flex'
        container.style.gap = '4px'

        const colon = document.createElement('span')
        colon.textContent = ':'
        
        // Wrapper for label + colon
        const leftSide = document.createElement('div')
        leftSide.append(label, colon)

        const isTimeStat = labelText === 'cooldown' || labelText === 'duration'
        const suffix = isTimeStat ? 's' : ''

        const value = document.createElement('span')
        value.className = 'value'
        value.textContent = valueText + suffix

        container.appendChild(value)

        if (nextValueText !== null && nextValueText !== undefined) {
            const arrow = document.createElement('span')
            arrow.textContent = '->'
            arrow.style.margin = '0 4px'
            arrow.style.color = '#666'
            
            const nextValue = document.createElement('span')
            nextValue.className = 'stat-upgrade-value'
            nextValue.textContent = nextValueText + suffix
            
            container.appendChild(arrow)
            container.appendChild(nextValue)
        }

        row.append(leftSide, container)
        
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
