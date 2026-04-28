import { _decorator, Component, Node, Label, Button, Color, Vec3, Sprite, UITransform, Size, Layers, Graphics } from 'cc';
import { taskAchievementManager, TaskData, AchievementData, TaskStatus } from './TaskAchievement';

const { ccclass, property } = _decorator;

@ccclass('TaskAchievementPanel')
export class TaskAchievementPanel extends Component {
    private isPanelOpen: boolean = false;
    private panelNode: Node = null;
    private maskNode: Node = null;
    private taskButtonNode: Node = null;
    private notificationDot: Node = null;
    private taskContentNode: Node = null;
    private achievementContentNode: Node = null;
    private currentTab: 'task' | 'achievement' = 'task';

    onLoad() {
        console.log('[TaskAchievementPanel] onLoad');
        this.createTaskButton();
        this.createPanel();
        this.checkForNotifications();
    }

    update(deltaTime: number) {
        if (this.notificationDot) {
            this.checkForNotifications();
        }
    }

    private createColoredNode(name: string, width: number, height: number, color: Color): Node {
        const node = new Node(name);
        node.layer = Layers.Enum.UI_2D;
        
        const uiTransform = node.addComponent(UITransform);
        uiTransform.setContentSize(new Size(width, height));
        uiTransform.setAnchorPoint(0.5, 0.5);
        
        const graphics = node.addComponent(Graphics);
        graphics.strokeColor = new Color(0, 0, 0, 0);
        graphics.fillColor = color;
        graphics.rect(-width / 2, -height / 2, width, height);
        graphics.fill();
        
        return node;
    }

    private createTaskButton() {
        console.log('[TaskAchievementPanel] 创建任务按钮');
        
        this.taskButtonNode = new Node('TaskButton');
        this.taskButtonNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(this.taskButtonNode);
        
        this.taskButtonNode.setPosition(new Vec3(-450, 300, 0));
        
        const buttonWidth = 100;
        const buttonHeight = 50;
        
        const uiTransform = this.taskButtonNode.addComponent(UITransform);
        uiTransform.setContentSize(new Size(buttonWidth, buttonHeight));
        uiTransform.setAnchorPoint(0.5, 0.5);
        
        const graphics = this.taskButtonNode.addComponent(Graphics);
        graphics.strokeColor = new Color(0, 0, 0, 0);
        graphics.fillColor = new Color(80, 150, 255, 255);
        graphics.roundRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 8);
        graphics.fill();
        
        const labelNode = new Node('Label');
        labelNode.layer = Layers.Enum.UI_2D;
        this.taskButtonNode.addChild(labelNode);
        
        const labelTransform = labelNode.addComponent(UITransform);
        labelTransform.setContentSize(new Size(80, 30));
        
        const label = labelNode.addComponent(Label);
        label.string = '任务成就';
        label.fontSize = 20;
        label.color = new Color(255, 255, 255, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        
        const button = this.taskButtonNode.addComponent(Button);
        button.transition = Button.Transition.SCALE;
        button.zoomScale = 1.1;
        button.target = this.taskButtonNode;
        
        this.taskButtonNode.on(Node.EventType.TOUCH_START, () => {
            this.togglePanel();
        }, this);
        
        this.notificationDot = new Node('NotificationDot');
        this.notificationDot.layer = Layers.Enum.UI_2D;
        this.taskButtonNode.addChild(this.notificationDot);
        
        const dotSize = 20;
        const dotTransform = this.notificationDot.addComponent(UITransform);
        dotTransform.setContentSize(new Size(dotSize, dotSize));
        dotTransform.setAnchorPoint(0.5, 0.5);
        
        const dotGraphics = this.notificationDot.addComponent(Graphics);
        dotGraphics.strokeColor = new Color(0, 0, 0, 0);
        dotGraphics.fillColor = new Color(255, 50, 50, 255);
        dotGraphics.circle(0, 0, dotSize / 2);
        dotGraphics.fill();
        
        this.notificationDot.setPosition(new Vec3(40, 20, 0));
        this.notificationDot.active = false;
    }

    private createPanel() {
        console.log('[TaskAchievementPanel] 创建任务面板');
        
        this.maskNode = new Node('Mask');
        this.maskNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(this.maskNode);
        
        const maskWidth = 2000;
        const maskHeight = 2000;
        
        const maskTransform = this.maskNode.addComponent(UITransform);
        maskTransform.setContentSize(new Size(maskWidth, maskHeight));
        maskTransform.setAnchorPoint(0.5, 0.5);
        
        const maskGraphics = this.maskNode.addComponent(Graphics);
        maskGraphics.strokeColor = new Color(0, 0, 0, 0);
        maskGraphics.fillColor = new Color(0, 0, 0, 180);
        maskGraphics.rect(-maskWidth / 2, -maskHeight / 2, maskWidth, maskHeight);
        maskGraphics.fill();
        
        this.maskNode.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
        }, this);
        
        this.panelNode = new Node('TaskAchievementPanel');
        this.panelNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(this.panelNode);
        
        this.panelNode.setPosition(new Vec3(0, 0, 0));
        
        const panelWidth = 600;
        const panelHeight = 500;
        
        const panelTransform = this.panelNode.addComponent(UITransform);
        panelTransform.setContentSize(new Size(panelWidth, panelHeight));
        panelTransform.setAnchorPoint(0.5, 0.5);
        
        const panelGraphics = this.panelNode.addComponent(Graphics);
        panelGraphics.strokeColor = new Color(255, 215, 0, 255);
        panelGraphics.lineWidth = 3;
        panelGraphics.fillColor = new Color(30, 30, 60, 255);
        panelGraphics.roundRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 15);
        panelGraphics.fill();
        panelGraphics.stroke();
        
        this.createTitle();
        this.createTabButtons();
        this.createContentAreas();
        this.createCloseButton();
        
        this.maskNode.active = false;
        this.panelNode.active = false;
    }

    private createTitle() {
        const titleNode = new Node('Title');
        titleNode.layer = Layers.Enum.UI_2D;
        this.panelNode.addChild(titleNode);
        
        titleNode.setPosition(new Vec3(0, 220, 0));
        
        const titleTransform = titleNode.addComponent(UITransform);
        titleTransform.setContentSize(new Size(200, 40));
        
        const titleLabel = titleNode.addComponent(Label);
        titleLabel.string = '任务与成就';
        titleLabel.fontSize = 28;
        titleLabel.color = new Color(255, 215, 0, 255);
        titleLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        titleLabel.verticalAlign = Label.VerticalAlign.CENTER;
    }

    private createTabButtons() {
        const taskTabNode = this.createColoredNode('TaskTab', 120, 40, new Color(100, 150, 255, 255));
        this.panelNode.addChild(taskTabNode);
        taskTabNode.setPosition(new Vec3(-120, 170, 0));
        
        const taskTabGraphics = taskTabNode.getComponent(Graphics);
        taskTabGraphics.clear();
        taskTabGraphics.strokeColor = new Color(0, 0, 0, 0);
        taskTabGraphics.fillColor = new Color(100, 150, 255, 255);
        taskTabGraphics.roundRect(-60, -20, 120, 40, 8);
        taskTabGraphics.fill();
        
        const taskTabLabelNode = new Node('Label');
        taskTabLabelNode.layer = Layers.Enum.UI_2D;
        taskTabNode.addChild(taskTabLabelNode);
        
        const taskTabLabelTransform = taskTabLabelNode.addComponent(UITransform);
        taskTabLabelTransform.setContentSize(new Size(100, 30));
        
        const taskTabLabel = taskTabLabelNode.addComponent(Label);
        taskTabLabel.string = '每日任务';
        taskTabLabel.fontSize = 18;
        taskTabLabel.color = new Color(255, 255, 255, 255);
        taskTabLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        taskTabLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const taskTabButton = taskTabNode.addComponent(Button);
        taskTabButton.transition = Button.Transition.SCALE;
        taskTabButton.zoomScale = 1.05;
        taskTabButton.target = taskTabNode;
        
        taskTabNode.on(Node.EventType.TOUCH_START, () => {
            this.switchTab('task');
        }, this);
        
        const achievementTabNode = this.createColoredNode('AchievementTab', 120, 40, new Color(80, 80, 120, 255));
        this.panelNode.addChild(achievementTabNode);
        achievementTabNode.setPosition(new Vec3(120, 170, 0));
        
        const achievementTabGraphics = achievementTabNode.getComponent(Graphics);
        achievementTabGraphics.clear();
        achievementTabGraphics.strokeColor = new Color(0, 0, 0, 0);
        achievementTabGraphics.fillColor = new Color(80, 80, 120, 255);
        achievementTabGraphics.roundRect(-60, -20, 120, 40, 8);
        achievementTabGraphics.fill();
        
        const achievementTabLabelNode = new Node('Label');
        achievementTabLabelNode.layer = Layers.Enum.UI_2D;
        achievementTabNode.addChild(achievementTabLabelNode);
        
        const achievementTabLabelTransform = achievementTabLabelNode.addComponent(UITransform);
        achievementTabLabelTransform.setContentSize(new Size(100, 30));
        
        const achievementTabLabel = achievementTabLabelNode.addComponent(Label);
        achievementTabLabel.string = '成就';
        achievementTabLabel.fontSize = 18;
        achievementTabLabel.color = new Color(200, 200, 200, 255);
        achievementTabLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        achievementTabLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const achievementTabButton = achievementTabNode.addComponent(Button);
        achievementTabButton.transition = Button.Transition.SCALE;
        achievementTabButton.zoomScale = 1.05;
        achievementTabButton.target = achievementTabNode;
        
        achievementTabNode.on(Node.EventType.TOUCH_START, () => {
            this.switchTab('achievement');
        }, this);
    }

    private createContentAreas() {
        const taskContainer = this.createColoredNode('TaskContent', 560, 320, new Color(20, 20, 40, 255));
        this.panelNode.addChild(taskContainer);
        taskContainer.setPosition(new Vec3(0, -30, 0));
        
        const taskGraphics = taskContainer.getComponent(Graphics);
        taskGraphics.clear();
        taskGraphics.strokeColor = new Color(100, 100, 150, 255);
        taskGraphics.lineWidth = 2;
        taskGraphics.fillColor = new Color(20, 20, 40, 255);
        taskGraphics.roundRect(-280, -160, 560, 320, 10);
        taskGraphics.fill();
        taskGraphics.stroke();
        
        this.taskContentNode = taskContainer;
        
        const achievementContainer = this.createColoredNode('AchievementContent', 560, 320, new Color(20, 20, 40, 255));
        this.panelNode.addChild(achievementContainer);
        achievementContainer.setPosition(new Vec3(0, -30, 0));
        
        const achievementGraphics = achievementContainer.getComponent(Graphics);
        achievementGraphics.clear();
        achievementGraphics.strokeColor = new Color(100, 100, 150, 255);
        achievementGraphics.lineWidth = 2;
        achievementGraphics.fillColor = new Color(20, 20, 40, 255);
        achievementGraphics.roundRect(-280, -160, 560, 320, 10);
        achievementGraphics.fill();
        achievementGraphics.stroke();
        
        this.achievementContentNode = achievementContainer;
        this.achievementContentNode.active = false;
    }

    private createCloseButton() {
        const closeButtonNode = this.createColoredNode('CloseButton', 40, 40, new Color(200, 80, 80, 255));
        this.panelNode.addChild(closeButtonNode);
        closeButtonNode.setPosition(new Vec3(260, 220, 0));
        
        const closeGraphics = closeButtonNode.getComponent(Graphics);
        closeGraphics.clear();
        closeGraphics.strokeColor = new Color(0, 0, 0, 0);
        closeGraphics.fillColor = new Color(200, 80, 80, 255);
        closeGraphics.circle(0, 0, 20);
        closeGraphics.fill();
        
        const closeLabelNode = new Node('Label');
        closeLabelNode.layer = Layers.Enum.UI_2D;
        closeButtonNode.addChild(closeLabelNode);
        
        const closeLabelTransform = closeLabelNode.addComponent(UITransform);
        closeLabelTransform.setContentSize(new Size(30, 30));
        
        const closeLabel = closeLabelNode.addComponent(Label);
        closeLabel.string = 'X';
        closeLabel.fontSize = 24;
        closeLabel.color = new Color(255, 255, 255, 255);
        closeLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        closeLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const closeButton = closeButtonNode.addComponent(Button);
        closeButton.transition = Button.Transition.SCALE;
        closeButton.zoomScale = 1.1;
        closeButton.target = closeButtonNode;
        
        closeButtonNode.on(Node.EventType.TOUCH_START, () => {
            this.closePanel();
        }, this);
    }

    private switchTab(tab: 'task' | 'achievement') {
        this.currentTab = tab;
        
        if (this.taskContentNode) {
            this.taskContentNode.active = tab === 'task';
        }
        if (this.achievementContentNode) {
            this.achievementContentNode.active = tab === 'achievement';
        }
        
        if (tab === 'task') {
            this.refreshTaskList();
        } else {
            this.refreshAchievementList();
        }
    }

    private togglePanel() {
        this.isPanelOpen = !this.isPanelOpen;
        
        if (this.panelNode && this.maskNode) {
            this.maskNode.active = this.isPanelOpen;
            this.panelNode.active = this.isPanelOpen;
            
            if (this.isPanelOpen) {
                if (this.currentTab === 'task') {
                    this.refreshTaskList();
                } else {
                    this.refreshAchievementList();
                }
            }
        }
    }

    private closePanel() {
        this.isPanelOpen = false;
        if (this.panelNode && this.maskNode) {
            this.maskNode.active = false;
            this.panelNode.active = false;
        }
    }

    private checkForNotifications() {
        if (!this.notificationDot) return;
        
        const tasks = taskAchievementManager.getDailyTasks();
        const hasClaimableTask = tasks.some(task => task.status === TaskStatus.Completed);
        
        this.notificationDot.active = hasClaimableTask;
    }

    private refreshTaskList() {
        if (!this.taskContentNode) return;
        
        this.taskContentNode.removeAllChildren();
        
        const tasks = taskAchievementManager.getDailyTasks();
        console.log('[TaskAchievementPanel] 刷新任务列表，任务数量:', tasks.length);
        
        tasks.forEach((task, index) => {
            this.createTaskItem(task, index);
        });
    }

    private createTaskItem(task: TaskData, index: number) {
        const itemNode = this.createColoredNode(`TaskItem_${task.id}`, 540, 70, new Color(60, 60, 100, 255));
        this.taskContentNode.addChild(itemNode);
        
        const yOffset = 120 - index * 80;
        itemNode.setPosition(new Vec3(0, yOffset, 0));
        
        const itemGraphics = itemNode.getComponent(Graphics);
        itemGraphics.clear();
        itemGraphics.strokeColor = new Color(80, 80, 120, 255);
        itemGraphics.lineWidth = 1;
        itemGraphics.fillColor = new Color(60, 60, 100, 255);
        itemGraphics.roundRect(-270, -35, 540, 70, 8);
        itemGraphics.fill();
        itemGraphics.stroke();
        
        const nameLabelNode = new Node('NameLabel');
        nameLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(nameLabelNode);
        nameLabelNode.setPosition(new Vec3(-220, 15, 0));
        
        const nameTransform = nameLabelNode.addComponent(UITransform);
        nameTransform.setContentSize(new Size(150, 25));
        
        const nameLabel = nameLabelNode.addComponent(Label);
        nameLabel.string = task.name;
        nameLabel.fontSize = 16;
        nameLabel.color = new Color(255, 215, 0, 255);
        nameLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
        nameLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const descLabelNode = new Node('DescLabel');
        descLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(descLabelNode);
        descLabelNode.setPosition(new Vec3(-220, -15, 0));
        
        const descTransform = descLabelNode.addComponent(UITransform);
        descTransform.setContentSize(new Size(200, 20));
        
        const descLabel = descLabelNode.addComponent(Label);
        descLabel.string = task.description;
        descLabel.fontSize = 12;
        descLabel.color = new Color(180, 180, 180, 255);
        descLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
        descLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const progressLabelNode = new Node('ProgressLabel');
        progressLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(progressLabelNode);
        progressLabelNode.setPosition(new Vec3(50, 0, 0));
        
        const progressTransform = progressLabelNode.addComponent(UITransform);
        progressTransform.setContentSize(new Size(80, 25));
        
        const progressLabel = progressLabelNode.addComponent(Label);
        progressLabel.string = `${task.progress.current}/${task.progress.target}`;
        progressLabel.fontSize = 16;
        progressLabel.color = task.progress.current >= task.progress.target 
            ? new Color(50, 255, 50, 255) 
            : new Color(255, 255, 255, 255);
        progressLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        progressLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const rewardLabelNode = new Node('RewardLabel');
        rewardLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(rewardLabelNode);
        rewardLabelNode.setPosition(new Vec3(150, 0, 0));
        
        const rewardTransform = rewardLabelNode.addComponent(UITransform);
        rewardTransform.setContentSize(new Size(60, 25));
        
        const rewardLabel = rewardLabelNode.addComponent(Label);
        rewardLabel.string = `奖励:${task.reward}`;
        rewardLabel.fontSize = 12;
        rewardLabel.color = new Color(255, 200, 100, 255);
        rewardLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        rewardLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        let statusText = '';
        let showClaimButton = false;

        switch (task.status) {
            case TaskStatus.InProgress:
                statusText = '进行中';
                break;
            case TaskStatus.Completed:
                statusText = '已完成';
                showClaimButton = true;
                break;
            case TaskStatus.Claimed:
                statusText = '已领取';
                break;
        }
        
        if (showClaimButton) {
            const claimButtonNode = this.createColoredNode('ClaimButton', 70, 35, new Color(50, 180, 80, 255));
            itemNode.addChild(claimButtonNode);
            claimButtonNode.setPosition(new Vec3(230, 0, 0));
            
            const claimGraphics = claimButtonNode.getComponent(Graphics);
            claimGraphics.clear();
            claimGraphics.strokeColor = new Color(0, 0, 0, 0);
            claimGraphics.fillColor = new Color(50, 180, 80, 255);
            claimGraphics.roundRect(-35, -17.5, 70, 35, 6);
            claimGraphics.fill();
            
            const claimLabelNode = new Node('Label');
            claimLabelNode.layer = Layers.Enum.UI_2D;
            claimButtonNode.addChild(claimLabelNode);
            
            const claimLabelTransform = claimLabelNode.addComponent(UITransform);
            claimLabelTransform.setContentSize(new Size(60, 25));
            
            const claimLabel = claimLabelNode.addComponent(Label);
            claimLabel.string = '领取';
            claimLabel.fontSize = 14;
            claimLabel.color = new Color(255, 255, 255, 255);
            claimLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
            claimLabel.verticalAlign = Label.VerticalAlign.CENTER;
            
            const claimButton = claimButtonNode.addComponent(Button);
            claimButton.transition = Button.Transition.SCALE;
            claimButton.zoomScale = 1.1;
            claimButton.target = claimButtonNode;
            
            claimButtonNode.on(Node.EventType.TOUCH_START, () => {
                const success = taskAchievementManager.claimTaskReward(task.id);
                if (success) {
                    console.log('[TaskAchievementPanel] 领取奖励成功:', task.name);
                    this.refreshTaskList();
                }
            }, this);
        } else {
            const statusLabelNode = new Node('StatusLabel');
            statusLabelNode.layer = Layers.Enum.UI_2D;
            itemNode.addChild(statusLabelNode);
            statusLabelNode.setPosition(new Vec3(230, 0, 0));
            
            const statusTransform = statusLabelNode.addComponent(UITransform);
            statusTransform.setContentSize(new Size(70, 35));
            
            const statusLabel = statusLabelNode.addComponent(Label);
            statusLabel.string = statusText;
            statusLabel.fontSize = 14;
            statusLabel.color = task.status === TaskStatus.Claimed 
                ? new Color(150, 150, 150, 255) 
                : new Color(100, 200, 255, 255);
            statusLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
            statusLabel.verticalAlign = Label.VerticalAlign.CENTER;
        }
    }

    private refreshAchievementList() {
        if (!this.achievementContentNode) return;
        
        this.achievementContentNode.removeAllChildren();
        
        const achievements = taskAchievementManager.getAchievements();
        console.log('[TaskAchievementPanel] 刷新成就列表，成就数量:', achievements.length);
        
        achievements.forEach((achievement, index) => {
            this.createAchievementItem(achievement, index);
        });
    }

    private createAchievementItem(achievement: AchievementData, index: number) {
        const bgColor = achievement.unlocked 
            ? new Color(50, 100, 80, 255) 
            : new Color(60, 60, 80, 255);
            
        const itemNode = this.createColoredNode(`AchievementItem_${achievement.id}`, 540, 70, bgColor);
        this.achievementContentNode.addChild(itemNode);
        
        const yOffset = 120 - index * 80;
        itemNode.setPosition(new Vec3(0, yOffset, 0));
        
        const itemGraphics = itemNode.getComponent(Graphics);
        itemGraphics.clear();
        itemGraphics.strokeColor = achievement.unlocked 
            ? new Color(100, 200, 150, 255) 
            : new Color(80, 80, 100, 255);
        itemGraphics.lineWidth = 1;
        itemGraphics.fillColor = bgColor;
        itemGraphics.roundRect(-270, -35, 540, 70, 8);
        itemGraphics.fill();
        itemGraphics.stroke();
        
        const nameLabelNode = new Node('NameLabel');
        nameLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(nameLabelNode);
        nameLabelNode.setPosition(new Vec3(-220, 15, 0));
        
        const nameTransform = nameLabelNode.addComponent(UITransform);
        nameTransform.setContentSize(new Size(150, 25));
        
        const nameLabel = nameLabelNode.addComponent(Label);
        nameLabel.string = achievement.name;
        nameLabel.fontSize = 16;
        nameLabel.color = achievement.unlocked 
            ? new Color(255, 215, 0, 255) 
            : new Color(150, 150, 150, 255);
        nameLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
        nameLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const descLabelNode = new Node('DescLabel');
        descLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(descLabelNode);
        descLabelNode.setPosition(new Vec3(-220, -15, 0));
        
        const descTransform = descLabelNode.addComponent(UITransform);
        descTransform.setContentSize(new Size(200, 20));
        
        const descLabel = descLabelNode.addComponent(Label);
        descLabel.string = achievement.description;
        descLabel.fontSize = 12;
        descLabel.color = new Color(180, 180, 180, 255);
        descLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
        descLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        let currentProgress = 0;
        if (achievement.eventType === 'harvest_crop') {
            currentProgress = taskAchievementManager.getTotalHarvestCount();
        } else if (achievement.eventType === 'weed') {
            currentProgress = taskAchievementManager.getTotalWeedCount();
        }
        
        const progressLabelNode = new Node('ProgressLabel');
        progressLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(progressLabelNode);
        progressLabelNode.setPosition(new Vec3(80, 0, 0));
        
        const progressTransform = progressLabelNode.addComponent(UITransform);
        progressTransform.setContentSize(new Size(100, 25));
        
        const progressLabel = progressLabelNode.addComponent(Label);
        const displayProgress = Math.min(currentProgress, achievement.targetCount);
        progressLabel.string = `进度: ${displayProgress}/${achievement.targetCount}`;
        progressLabel.fontSize = 14;
        progressLabel.color = achievement.unlocked 
            ? new Color(50, 255, 50, 255) 
            : new Color(255, 255, 255, 255);
        progressLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        progressLabel.verticalAlign = Label.VerticalAlign.CENTER;
        
        const statusLabelNode = new Node('StatusLabel');
        statusLabelNode.layer = Layers.Enum.UI_2D;
        itemNode.addChild(statusLabelNode);
        statusLabelNode.setPosition(new Vec3(220, 0, 0));
        
        const statusTransform = statusLabelNode.addComponent(UITransform);
        statusTransform.setContentSize(new Size(80, 35));
        
        const statusLabel = statusLabelNode.addComponent(Label);
        statusLabel.string = achievement.unlocked ? '已解锁' : '未解锁';
        statusLabel.fontSize = 14;
        statusLabel.color = achievement.unlocked 
            ? new Color(50, 255, 50, 255) 
            : new Color(150, 150, 150, 255);
        statusLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        statusLabel.verticalAlign = Label.VerticalAlign.CENTER;
    }
}
