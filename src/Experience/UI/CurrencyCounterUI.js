import Experience from '../Experience.js'

export default class CurrencyCounterUI {
    constructor() {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter
        this.uiElements = {}
        this.getUIElements()
        this.addEventListeners()
        this.init()
    }

    init() {
        const coins = this.experience.currencyManager.getCoins()
        this.updateCoinCount(coins)
    }

    getUIElements() {
        this.uiElements.container = document.querySelector('.currency-counter')
        this.uiElements.count = document.querySelector('.currency-counter__count')
    }

    addEventListeners() {
        this.eventEmitter.on('currencyChanged', (coins) => {
            this.updateCoinCount(coins)
        })
    }

    updateCoinCount(coins) {
        if (!this.uiElements.count) return
        this.uiElements.count.textContent = String(coins)
    }
}
