import Experience from '../Experience.js'

export default class PauseMenuUI {
    constructor() {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter

        this.uiElements = {}

        this.getUIElements()
        this.addEventListeners()
        this.init()
    }

    init() {
        this.hide()
        this.syncPauseState()
    }

    getUIElements() {
        this.uiElements.root = document.querySelector('.pause-screen')
        this.uiElements.menu = document.querySelector('.pause-screen-menu')
        this.uiElements.pauseBtn = document.querySelector('.pause-btn')
        this.uiElements.restartBtn = document.querySelector('.restart-btn')
    }

    addEventListeners() {
        this.uiElements.pauseBtn.addEventListener('click', () => {
            this.togglePause()
        })

        this.uiElements.restartBtn.addEventListener('click', () => {
            this.restartGame()
        })
    }

    togglePause() {
        this.experience.isPaused = !this.experience.isPaused
        this.syncPauseState()
        this.eventEmitter.trigger('pauseToggled', [this.experience.isPaused])
    }

    syncPauseState() {
        if (this.experience.isPaused) {
            this.uiElements.pauseBtn.textContent = 'Resume'
        } else {
            this.uiElements.pauseBtn.textContent = 'Pause'
        }
    }

    show() {
        this.uiElements.root.style.display = 'flex'
    }

    hide() {
        this.uiElements.root.style.display = 'flex'
    }

    restartGame() {
        this.experience.isPaused = false
        this.hide()
        if (this.experience.world && this.experience.world.restart) {
             this.experience.world.restart()
        }
        this.eventEmitter.trigger('restartGame')
    }
}
