import Experience from '../Experience.js'
import { TOWERS_PRICE } from '../../../static/Configs/GameConfig.js'

export default class TowerSelectionUI {
    constructor() {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter

        this.uiElements = {}
        this.getUIElements()
        this.addEventListeners()
        this.currentFoundation = null
        // Show tower menu when a foundation is selected
        this.eventEmitter.on('foundationSelected', (foundation) => {
            if (foundation.getTower()) {
                return
            }
            this.currentFoundation = foundation
            this.toggleElementVisibility(this.uiElements.container, 'show')
        })
        this.injectPrices()
    }

    getUIElements() {
        this.uiElements.container = document.querySelector('.tower-menu')
        this.uiElements.buttons = document.querySelectorAll('.tower-card__btn')
        this.uiElements.closeBtn = document.querySelector('.close-btn-tower-menu')
    }

    addEventListeners() {
        if (!this.uiElements.buttons) return

        this.uiElements.buttons.forEach(button => {
            button.addEventListener('click', () => {
                const towerType = button.dataset.tower
                this.handleTowerSelection(towerType)
            })
        })
        this.uiElements.closeBtn?.addEventListener('click', () => {
            this.toggleElementVisibility(this.uiElements.container, 'hide')
        })
    }

    handleTowerSelection(towerType) {
        if (!this.currentFoundation) return

        if (this.currentFoundation.getTower()) {
            return
        }

        this.eventEmitter.trigger('towerSelected', [
            this.currentFoundation,
            towerType,
        ])

        this.toggleElementVisibility(this.uiElements.container, 'hide')
    }

    injectPrices() {
        this.uiElements.buttons.forEach(button => {
            const towerType = button.dataset.tower
            const price = TOWERS_PRICE[towerType]
            if (typeof price !== 'number') return
            button.textContent = `Build (${price})`
        })
    }

    toggleElementVisibility(element, action = 'toggle') {
        if (!element) return

        if (action === 'show') {
            element.style.display = 'flex'
            this.experience.world.raycastManager.disableRaycast()
        }
        else if (action === 'hide') {
            element.style.display = 'none'
            this.experience.world.raycastManager.enableRaycast()
        }
        else if (action === 'toggle') {
            const isVisible = element.style.display === 'flex'
            element.style.display = isVisible ? 'none' : 'flex'
        }
    }

    reset() {
        this.toggleElementVisibility(this.uiElements.container, 'hide')
        this.resetCurrentFoundation()
    }

    resetCurrentFoundation() {
        this.currentFoundation = null
    }
}
