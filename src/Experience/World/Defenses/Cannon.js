import * as THREE from "three";
import Experience from "../../Experience.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import gsap from "gsap";
import { DefenderLevelDataConfig } from '../../../../static/Configs/DefenderLevelDataConfig.js'

export default class Cannon {
    static enemies = [];

    constructor({resourceName = "cannon", position = { x: 0, y: 0, z: 0 }}) {
        this.experience = new Experience();
        this.scene = this.experience.scene;
        this.resources = this.experience.resources;
        this.time = this.experience.time;
        this.debug = this.experience.debug;
        this.type = 'cannon'
        
        this.position = position;
        this.scale = 0.3;
        this.level = 0;
        this.upgrade(1);

        this.shotDelay = 800;
        this.lastShot = performance.now() + this.shotDelay;

        this.spheres = [];

        this.gravity = 29.8 * this.scale;

        this.resource = this.resources.items[resourceName];
        this.setModel();

        Cannon.enemies = this.experience.world.enemySpawner.getEnemies()
    }

    getRangeData() {
        const config = DefenderLevelDataConfig[this.type]
        if (!config) return { current: this.range, next: null }

        const currentStats = config[this.level]
        const nextStats = config[this.level + 1]

        return {
            current: currentStats ? currentStats.range : this.range,
            next: nextStats ? nextStats.range : null
        }
    }

    upgrade(level) {
        this.level = level;
        const stats = DefenderLevelDataConfig[this.type][level]
        if (stats) {
            const oldRange = this.range
            const oldDamage = this.damage
            const oldsplash = this.splash
            const oldCooldown = this.cooldown

            this.range = stats.range;
            this.damage = stats.damage;
            this.splash = stats.splash;
            this.cooldown = stats.cooldown * 1000;
            
            // console.log(`[Cannon] Upgraded to level ${level}`)
            // console.log(`Range: ${oldRange} -> ${this.range}`)
            // console.log(`Damage: ${oldDamage} -> ${this.damage}`)
            // console.log(`splash: ${oldsplash} -> ${this.splash}`)
            // console.log(`Cooldown: ${oldCooldown} -> ${this.cooldown}`)
        }
    }

    setModel() {
        this.model = clone(this.resource.scene);
        this.model.position.set(this.position.x, this.position.y, this.position.z);
        this.model.scale.setScalar(this.scale);
        this.scene.add(this.model);

        this.barrel = null;
        this.model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                if (child.name === "Object_5") this.barrel = child;
            }
        });

        this.initialPos = this.barrel.position.clone();
    }

    spawnSphere(target) {
        if (!target?.model) return;

        gsap.to(this.barrel.scale, {
            z: this.barrel.scale.z - 0.2,
            duration: 0.2,
            yoyo: true,
            repeat: 1,
        });

        gsap.to(this.barrel.position, {
            x: this.initialPos.x + 1,
            duration: 0.1,
            yoyo: true,
            repeat: 1,
        });

        const sphere = {};

        sphere.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.3 * this.scale, 16, 16),
            new THREE.MeshStandardMaterial({ color: "black" })
        );

        const spawnPos = this.model.position
            .clone()
            .add(new THREE.Vector3(0, 2.1 * this.scale, 0));

        sphere.mesh.position.copy(spawnPos);
        this.scene.add(sphere.mesh);

        const targetPos = target.model.position.clone();
        targetPos.y += 0.5 * this.scale;

        const distance = spawnPos.distanceTo(targetPos);
        const arcHeight = Math.max(2.5 * this.scale, distance * 0.6 * this.scale);

        sphere.velocity = this.computeLaunchVelocity(
            spawnPos,
            targetPos,
            arcHeight,
            this.gravity
        );

        sphere.life = 0;
        sphere.update = (dt) => this.updateSphere(sphere, dt);

        this.spheres.push(sphere);
    }

    computeLaunchVelocity(spawn, target, peakOffset, g) {
        const peakY = Math.max(spawn.y, target.y) + peakOffset;

        const tUp = Math.sqrt((2 * (peakY - spawn.y)) / g);
        const tDown = Math.sqrt((2 * (peakY - target.y)) / g);
        const t = tUp + tDown;

        const delta = target.clone().sub(spawn);
        delta.y += 0.5 * g * t * t;

        return delta.divideScalar(t);
    }

    updateSphere(sphere, dt) {
        if (!sphere.mesh) return;

        sphere.velocity.y -= this.gravity * dt;
        sphere.mesh.position.addScaledVector(sphere.velocity, dt);

        sphere.life += dt * 1000;
        if (sphere.life > 5000) {
            this.disposeSphere(sphere);
            return;
        }

        if (sphere.mesh.position.y <= 0) {
            this.applySplashDamage(sphere.mesh.position);
            this.disposeSphere(sphere);
        }
    }

    applySplashDamage(hitPos) {
        Cannon.enemies.forEach((enemy) => {
            if (!enemy.model || enemy.isDying) return;
            if (enemy.model.position.distanceTo(hitPos) <= this.splash) {
                enemy.takeDamage(this.damage);
            }
        });
    }

    getNearestEnemy() {
        let nearest = null;
        let minDist = Infinity;

        Cannon.enemies.forEach((e) => {
            if (!e.model) return;
            const d = this.model.position.distanceTo(e.model.position);
            if (d < minDist && d <= this.range) {
                minDist = d;
                nearest = e;
            }
        });
        return nearest;
    }

    updateSpheres() {
        const dt = this.time.delta / 1000;

        for (let i = this.spheres.length - 1; i >= 0; i--) {
            this.spheres[i].update(dt);
        }
    }

    update() {
        const now = performance.now();
        const target = this.getNearestEnemy();

        if (target && now - this.lastShot > this.cooldown) {
            this.spawnSphere(target);
            this.lastShot = now;
        }

        this.updateSpheres();
    }

    disposeSphere(sphere) {
        if (!sphere.mesh) return;
        this.scene.remove(sphere.mesh);
        sphere.mesh.geometry.dispose();
        sphere.mesh.material.dispose();
        sphere.mesh = null;

        const i = this.spheres.indexOf(sphere);
        if (i !== -1) this.spheres.splice(i, 1);
    }

    dispose() {
        this.spheres.forEach(s => this.disposeSphere(s));
        this.spheres = [];

        if (this.model) {
            this.scene.remove(this.model);
            this.model.traverse(child => {
                if (child.isMesh) {
                    child.geometry.dispose();
                    if (child.material.map) child.material.map.dispose();
                    child.material.dispose();
                }
            });
            this.model = null;
        }
    }
}
