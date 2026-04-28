import { _decorator, Component, Node, Label, Sprite, SpriteAtlas, Button, UITransform, UIOpacity, Vec3, Layers } from 'cc';
import { common } from './Common';
import { CropData } from './Crop';
import { playerData } from './PlayerData';
const { ccclass, property } = _decorator;

@ccclass('ShopItem')
export class ShopItem {
    public cropData: CropData = null!;
    public node: Node = null!;
    public nameLabel: Label = null!;
    public priceLabel: Label = null!;
    public buyButton: Button = null!;
    public sprite: Sprite = null!;
}

@ccclass('Shop')
export class Shop extends Component {
    @property({ type: Node })
    shopPanel: Node = null!;

    @property({ type: SpriteAtlas })
    cropAtlas: SpriteAtlas = null!;

    @property({ type: Node })
    itemTemplate: Node = null!;

    private _isOpen: boolean = false;
    private _shopItems: ShopItem[] = [];

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        
        if (this.shopPanel) {
            this.shopPanel.active = false;
        }
        
        this.initShopPanel();
    }

    initShopPanel() {
        if (!this.shopPanel) {
            this.createShopPanel();
        }
    }

    createShopPanel() {
        const panel = new Node('ShopPanel');
        panel.layer = Layers.Enum.UI_2D;
        
        const panelTransform = panel.addComponent(UITransform);
        panelTransform.setContentSize(600, 400);
        panel.setPosition(new Vec3(0, 0, 100));
        
        const panelOpacity = panel.addComponent(UIOpacity);
        panelOpacity.opacity = 255;
        
        panel.active = false;
        this.node.parent?.addChild(panel);
        this.shopPanel = panel;
        
        this.createCloseButton(panel);
        this.createShopItems(panel);
    }

    createCloseButton(parent: Node) {
        const closeBtn = new Node('CloseButton');
        closeBtn.layer = Layers.Enum.UI_2D;
        
        const closeTransform = closeBtn.addComponent(UITransform);
        closeTransform.setContentSize(60, 60);
        closeBtn.setPosition(new Vec3(270, 170, 0));
        
        const closeLabel = closeBtn.addComponent(Label);
        closeLabel.string = "X";
        closeLabel.fontSize = 30;
        closeLabel.color.set(255, 255, 255, 255);
        
        const closeButton = closeBtn.addComponent(Button);
        closeButton.transition = Button.Transition.SCALE;
        
        closeBtn.on(Node.EventType.TOUCH_START, () => {
            this.closeShop();
        }, this);
        
        parent.addChild(closeBtn);
    }

    createShopItems(parent: Node) {
        const crops = CropData.AllCrops;
        const startX = -220;
        const startY = 100;
        const gapX = 150;
        const gapY = -120;
        const itemsPerRow = 4;

        for (let i = 0; i < crops.length; i++) {
            const crop = crops[i];
            const row = Math.floor(i / itemsPerRow);
            const col = i % itemsPerRow;
            
            const itemNode = this.createShopItemNode(crop);
            itemNode.setPosition(new Vec3(
                startX + col * gapX,
                startY + row * gapY,
                0
            ));
            
            parent.addChild(itemNode);
            
            const shopItem = new ShopItem();
            shopItem.cropData = crop;
            shopItem.node = itemNode;
            this._shopItems.push(shopItem);
        }
    }

    createShopItemNode(crop: CropData): Node {
        const itemNode = new Node(`ShopItem_${crop.CropId}`);
        itemNode.layer = Layers.Enum.UI_2D;
        
        const itemTransform = itemNode.addComponent(UITransform);
        itemTransform.setContentSize(120, 100);
        
        const bgSprite = itemNode.addComponent(Sprite);
        bgSprite.color.set(50, 50, 50, 200);
        
        const iconNode = new Node('Icon');
        iconNode.layer = Layers.Enum.UI_2D;
        const iconTransform = iconNode.addComponent(UITransform);
        iconTransform.setContentSize(50, 50);
        iconNode.setPosition(new Vec3(0, 15, 0));
        
        const iconSprite = iconNode.addComponent(Sprite);
        if (this.cropAtlas) {
            const spriteFrame = this.cropAtlas.getSpriteFrame(`crop_${crop.CropId}_04`);
            if (spriteFrame) {
                iconSprite.spriteFrame = spriteFrame;
            }
        }
        
        itemNode.addChild(iconNode);
        
        const nameNode = new Node('NameLabel');
        nameNode.layer = Layers.Enum.UI_2D;
        const nameTransform = nameNode.addComponent(UITransform);
        nameTransform.setContentSize(100, 20);
        nameNode.setPosition(new Vec3(0, -10, 0));
        
        const nameLabel = nameNode.addComponent(Label);
        nameLabel.string = crop.CropName;
        nameLabel.fontSize = 14;
        nameLabel.color.set(255, 255, 255, 255);
        itemNode.addChild(nameNode);
        
        const priceNode = new Node('PriceLabel');
        priceNode.layer = Layers.Enum.UI_2D;
        const priceTransform = priceNode.addComponent(UITransform);
        priceTransform.setContentSize(100, 20);
        priceNode.setPosition(new Vec3(0, -30, 0));
        
        const priceLabel = priceNode.addComponent(Label);
        priceLabel.string = `价格: ${crop.BuyPrice}`;
        priceLabel.fontSize = 12;
        priceLabel.color.set(255, 215, 0, 255);
        itemNode.addChild(priceNode);
        
        const buyBtnNode = new Node('BuyButton');
        buyBtnNode.layer = Layers.Enum.UI_2D;
        const buyTransform = buyBtnNode.addComponent(UITransform);
        buyTransform.setContentSize(80, 25);
        buyBtnNode.setPosition(new Vec3(0, -50, 0));
        
        const buyBtnSprite = buyBtnNode.addComponent(Sprite);
        buyBtnSprite.color.set(0, 150, 0, 255);
        
        const buyBtnLabel = buyBtnNode.addComponent(Label);
        buyBtnLabel.string = "购买";
        buyBtnLabel.fontSize = 14;
        buyBtnLabel.color.set(255, 255, 255, 255);
        
        const buyButton = buyBtnNode.addComponent(Button);
        buyButton.transition = Button.Transition.SCALE;
        
        buyBtnNode.on(Node.EventType.TOUCH_START, () => {
            this.buySeed(crop);
        }, this);
        
        itemNode.addChild(buyBtnNode);
        
        return itemNode;
    }

    buySeed(crop: CropData) {
        if (playerData.gold >= crop.BuyPrice) {
            playerData.addGold(-crop.BuyPrice);
            playerData.addToInventory(crop.CropId, 1);
            console.log(`购买了 ${crop.CropName}，花费 ${crop.BuyPrice} 金币`);
            common.audioController.playSoundClick();
        } else {
            console.log(`金币不足！需要 ${crop.BuyPrice} 金币，当前只有 ${playerData.gold} 金币`);
        }
    }

    onTouchStart(event: Event) {
        console.log("点击了商店");
        common.audioController.playSoundClick();
        this.toggleShop();
    }

    toggleShop() {
        if (this._isOpen) {
            this.closeShop();
        } else {
            this.openShop();
        }
    }

    openShop() {
        if (this.shopPanel) {
            this.shopPanel.active = true;
            this._isOpen = true;
            console.log("商店已打开");
        }
    }

    closeShop() {
        if (this.shopPanel) {
            this.shopPanel.active = false;
            this._isOpen = false;
            console.log("商店已关闭");
        }
    }

    isOpen(): boolean {
        return this._isOpen;
    }
}
