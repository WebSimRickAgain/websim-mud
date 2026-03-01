export class Player {
  constructor(startPos) {
    this.x = startPos.x;
    this.y = startPos.y;
    this.inventory = [];
    this.health = 100;
    this.maxHealth = 100;
    this.equipment = {
      shirt: null,
      pants: null,
      jacket: null,
      shoes: null
    };
  }

  addItem(item) {
    this.inventory.push(item);
  }

  removeItem(item) {
    const index = this.inventory.indexOf(item);
    if (index > -1) {
      this.inventory.splice(index, 1);
    }
  }

  takeDamage(amount) {
    this.health -= amount;
    if (this.health < 0) this.health = 0;
  }

  heal(amount) {
    this.health += amount;
    if (this.health > this.maxHealth) this.health = this.maxHealth;
  }

  getPocketCapacity() {
    let capacity = 0;
    if (this.equipment.pants) capacity += this.equipment.pants.pockets || 0;
    if (this.equipment.jacket) capacity += this.equipment.jacket.pockets || 0;
    if (this.equipment.shirt && this.equipment.shirt.pockets) capacity += this.equipment.shirt.pockets;
    return capacity;
  }

  getInventoryWeight() {
    return this.inventory.reduce((sum, item) => sum + (item.weight || 1), 0);
  }

  isOverloaded() {
    return this.getInventoryWeight() > this.getPocketCapacity();
  }

  checkFumble() {
    if (this.isOverloaded() && Math.random() < 0.3) {
      const randomItem = this.inventory[Math.floor(Math.random() * this.inventory.length)];
      return randomItem;
    }
    return null;
  }

  wear(clothing) {
    const slot = clothing.slot;
    if (this.equipment[slot]) {
      return `You're already wearing ${this.equipment[slot].name}.`;
    }
    this.equipment[slot] = clothing;
    return `You put on the ${clothing.name}.`;
  }

  remove(slot) {
    if (!this.equipment[slot]) {
      return `You're not wearing anything on your ${slot}.`;
    }
    const item = this.equipment[slot];
    this.equipment[slot] = null;
    return item;
  }
}