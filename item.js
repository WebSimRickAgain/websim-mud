export class Item {
  constructor(name, description, consumable, x = 0, y = 0) {
    this.name = name;
    this.description = description;
    this.consumable = consumable;
    this.x = x;
    this.y = y;
  }

  use(player, game) {
    if (this.name.includes('Potion')) {
      player.heal(20);
      return 'You drink the potion and feel refreshed. (+20 HP)';
    } else if (this.name.includes('Bread')) {
      player.heal(10);
      return 'You eat the bread. (+10 HP)';
    } else if (this.name.includes('Sword')) {
      return 'You brandish your sword menacingly.';
    } else if (this.name.includes('Amulet')) {
      return 'The amulet glows warmly in your hand.';
    }
    return `You use the ${this.name}.`;
  }
}