import { _decorator, Component, Node, Label, Sprite, SpriteAtlas, Button, UITransform, UIOpacity, Vec3, Layers, Color } from 'cc';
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
    }

    start() {
        this.initShopPanel();
    }

    initShopPanel() {
        if (!this.shopPanel) {
            this.createShopPanel();
        }
    }

    createShopPanel() {
        const canvas = this.findCanvas();
        if (!canvas) {
            console.error("找不到Canvas节点！");
            return;
        }

        // 创建遮罩层（阻止点击穿透）
        const maskNode = new Node('ShopMask');
        maskNode.layer = Layers.Enum.UI_2D;
        const maskTransform = maskNode.addComponent(UITransform);
        maskTransform.setContentSize(2048, 1536);
        maskNode.setPosition(new Vec3(0, 0, 90));
        
        const maskSprite = maskNode.addComponent(Sprite);
        maskSprite.color = new Color(0, 0, 0, 150);
        
        // 遮罩层也要拦截点击
        maskNode.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
        }, this);
        
        canvas.addChild(maskNode);

        // 创建商店面板
        const panel = new Node('ShopPanel');
        panel.layer = Layers.Enum.UI_2D;
        
        const panelTransform = panel.addComponent(UITransform);
        panelTransform.setContentSize(700, 500);
        panel.setPosition(new Vec3(0, 0, 95));
        
        // 添加背景
        const bgNode = new Node('Background');
        bgNode.layer = Layers.Enum.UI_2D;
        const bgTransform = bgNode.addComponent(UITransform);
        bgTransform.setContentSize(700, 500);
        bgNode.setPosition(new Vec3(0, 0, 0));
        
        const bgSprite = bgNode.addComponent(Sprite);
        bgSprite.color = new Color(80, 80, 100, 255);
        
        panel.addChild(bgNode);
        
        // 拦截面板点击
        panel.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
        }, this);
        
        panel.active = false;
        canvas.addChild(panel);
        this.shopPanel = panel;
        
        // 保存遮罩引用
        (this as any)._maskNode = maskNode;
        maskNode.active = false;
        
        this.createCloseButton(panel);
        this.createTitle(panel);
        this.createShopItems(panel);
    }

    findCanvas(): Node | null {
        let node: Node | null = this.node;
        while (node) {
            if (node.name === 'Canvas') {
                return node;
            }
            node = node.parent;
        }
        return null;
    }

    createTitle(parent: Node) {
        const titleNode = new Node('Title');
        titleNode.layer = Layers.Enum.UI_2D;
        
        const titleTransform = titleNode.addComponent(UITransform);
        titleTransform.setContentSize(200, 40);
        titleNode.setPosition(new Vec3(0, 200, 1));
        
        const titleLabel = titleNode.addComponent(Label);
        titleLabel.string = "商店 - 购买种子";
        titleLabel.fontSize = 28;
        titleLabel.color = new Color(255, 255, 255, 255);
        
        parent.addChild(titleNode);
    }

    createCloseButton(parent: Node) {
        const closeBtn = new Node('CloseButton');
        closeBtn.layer = Layers.Enum.UI_2D;
        
        const closeTransform = closeBtn.addComponent(UITransform);
        closeTransform.setContentSize(50, 50);
        closeBtn.setPosition(new Vec3(300, 200, 1));
        
        const closeSprite = closeBtn.addComponent(Sprite);
        closeSprite.color = new Color(200, 50, 50, 255);
        
        const closeLabel = closeBtn.addComponent(Label);
        closeLabel.string = "X";
        closeLabel.fontSize = 28;
        closeLabel.color = new Color(255, 255, 255, 255);
        
        const closeButton = closeBtn.addComponent(Button);
        closeButton.transition = Button.Transition.SCALE;
        closeButton.target = closeBtn;
        
        closeBtn.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
            this.closeShop();
        }, this);
        
        parent.addChild(closeBtn);
    }

    getAtlas(): SpriteAtlas | null {
        if (this.cropAtlas) {
            return this.cropAtlas;
        }
        if (common.cropAtlas) {
            return common.cropAtlas;
        }
        return null;
    }

    createShopItems(parent: Node) {
        const crops = CropData.AllCrops;
        if (crops.length === 0) {
            console.log("作物数据还没加载，稍后再试");
            return;
        }

        // 先清理旧的
        for (let i = 0; i < this._shopItems.length; i++) {
            if (this._shopItems[i].node && this._shopItems[i].node.isValid) {
                this._shopItems[i].node.destroy();
            }
        }
        this._shopItems = [];

        const startX = -240;
        const startY = 120;
        const gapX = 160;
        const gapY = -140;
        const itemsPerRow = 4;

        for (let i = 0; i < crops.length; i++) {
            const crop = crops[i];
            const row = Math.floor(i / itemsPerRow);
            const col = i % itemsPerRow;
            
            const itemNode = this.createShopItemNode(crop);
            itemNode.setPosition(new Vec3(
                startX + col * gapX,
                startY + row * gapY,
                1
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
        itemTransform.setContentSize(140, 120);
        
        const bgSprite = itemNode.addComponent(Sprite);
        bgSprite.color = new Color(60, 60, 80, 255);
        
        // 拦截商品项点击
        itemNode.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
        }, this);

        // 图标
        const iconNode = new Node('Icon');
        iconNode.layer = Layers.Enum.UI_2D;
        const iconTransform = iconNode.addComponent(UITransform);
        iconTransform.setContentSize(50, 50);
        iconNode.setPosition(new Vec3(0, 25, 1));
        
        const iconSprite = iconNode.addComponent(Sprite);
        const atlas = this.getAtlas();
        if (atlas) {
            const spriteFrame = atlas.getSpriteFrame(`crop_${crop.CropId}_04`);
            if (spriteFrame) {
                iconSprite.spriteFrame = spriteFrame;
            } else {
                // 如果没有找到特定帧，使用默认帧
                const defaultFrame = atlas.getSpriteFrame('crop_start');
                if (defaultFrame) {
                    iconSprite.spriteFrame = defaultFrame;
                }
            }
        }
        
        itemNode.addChild(iconNode);
        
        // 名称
        const nameNode = new Node('NameLabel');
        nameNode.layer = Layers.Enum.UI_2D;
        const nameTransform = nameNode.addComponent(UITransform);
        nameTransform.setContentSize(120, 20);
        nameNode.setPosition(new Vec3(0, -10, 1));
        
        const nameLabel = nameNode.addComponent(Label);
        nameLabel.string = crop.CropName;
        nameLabel.fontSize = 16;
        nameLabel.color = new Color(255, 255, 255, 255);
        itemNode.addChild(nameNode);
        
        // 价格
        const priceNode = new Node('PriceLabel');
        priceNode.layer = Layers.Enum.UI_2D;
        const priceTransform = priceNode.addComponent(UITransform);
        priceTransform.setContentSize(120, 18);
        priceNode.setPosition(new Vec3(0, -30, 1));
        
        const priceLabel = priceNode.addComponent(Label);
        priceLabel.string = `价格: ${crop.BuyPrice} 金币`;
        priceLabel.fontSize = 12;
        priceLabel.color = new Color(255, 215, 0, 255);
        itemNode.addChild(priceNode);
        
        // 购买按钮
        const buyBtnNode = new Node('BuyButton');
        buyBtnNode.layer = Layers.Enum.UI_2D;
        const buyTransform = buyBtnNode.addComponent(UITransform);
        buyTransform.setContentSize(100, 30);
        buyBtnNode.setPosition(new Vec3(0, -55, 1));
        
        const buyBtnSprite = buyBtnNode.addComponent(Sprite);
        buyBtnSprite.color = new Color(0, 160, 50, 255);
        
        const buyBtnLabel = buyBtnNode.addComponent(Label);
        buyBtnLabel.string = "购买";
        buyBtnLabel.fontSize = 18;
        buyBtnLabel.color = new Color(255, 255, 255, 255);
        
        const buyButton = buyBtnNode.addComponent(Button);
        buyButton.transition = Button.Transition.SCALE;
        buyButton.target = buyBtnNode;
        
        // 使用闭包保存crop引用
        const cropId = crop.CropId;
        const cropPrice = crop.BuyPrice;
        const cropName = crop.CropName;
        
        buyBtnNode.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
            this.buySeed(cropId, cropPrice, cropName);
        }, this);
        
        itemNode.addChild(buyBtnNode);
        
        return itemNode;
    }

    buySeed(cropId: number, price: number, name: string) {
        console.log(`尝试购买 ${name}, 价格: ${price}`);
        
        if (playerData.gold >= price) {
            playerData.addGold(-price);
            playerData.addToInventory(cropId, 1);
            console.log(`购买成功！剩余金币: ${playerData.gold}`);
            common.audioController.playSoundClick();
        } else {
            console.log(`金币不足！需要 ${price} 金币，当前只有 ${playerData.gold} 金币`);
        }
    }

    onTouchStart(event: Event) {
        console.log("点击了商店按钮");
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
            // 如果商品列表是空的，重新创建
            if (this._shopItems.length === 0 && CropData.AllCrops.length > 0) {
                this.createShopItems(this.shopPanel);
            }
            
            // 显示遮罩
            const maskNode = (this as any)._maskNode;
            if (maskNode) {
                maskNode.active = true;
            }
            
            this.shopPanel.active = true;
            this._isOpen = true;
            console.log("商店已打开");
        } else {
            this.initShopPanel();
            if (this.shopPanel) {
                this.openShop();
            }
        }
    }

    closeShop() {
        if (this.shopPanel) {
            this.shopPanel.active = false;
            
            // 隐藏遮罩
            const maskNode = (this as any)._maskNode;
            if (maskNode) {
                maskNode.active = false;
            }
            
            this._isOpen = false;
            console.log("商店已关闭");
        }
    }

    isOpen(): boolean {
        return this._isOpen;
    }
}
