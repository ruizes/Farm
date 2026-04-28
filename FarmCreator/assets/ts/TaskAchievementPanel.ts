import { _decorator, Component, Node, Label, Button, Color, Vec3, Sprite, SpriteFrame, resources, UITransform, Size, UIOpacity, Layers } from 'cc';
import { taskAchievementManager, TaskData, AchievementData, TaskStatus } from './TaskAchievement';

const { ccclass, property } = _decorator;

@ccclass('TaskAchievementPanel')
export class TaskAchievementPanel extends Component {
    private isPanelOpen: boolean = false;
    private panelNode: Node = null;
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

    private createTaskButton() {
        console.log('[TaskAchievementPanel] 创建任务按钮');
        
        this.taskButtonNode = new Node('TaskButton');
        this.taskButtonNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(this.taskButtonNode);
        
        this.taskButtonNode.setPosition(new Vec3(-450, 300, 0));
        
        const uiTransform = this.taskButtonNode.addComponent(UITransform);
        uiTransform.setContentSize(new Size(100, 50));
        uiTransform.setAnchorPoint(0.5, 0.5);
        
        const sprite = this.taskButtonNode.addComponent(Sprite);
        sprite.color = new Color(80, 150, 255, 255);
        sprite.type = Sprite.Type.SIMPLE;
        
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
        
        const dotTransform = this.notificationDot.addComponent(UITransform);
        dotTransform.setContentSize(new Size(20, 20));
        dotTransform.setAnchorPoint(0.5, 0.5);
        
        const dotSprite = this.notificationDot.addComponent(Sprite);
        dotSprite.color = new Color(255, 50, 50, 255);
        dotSprite.type = Sprite.Type.SIMPLE;
        
        this.notificationDot.setPosition(new Vec3(40, 20, 0));
        this.notificationDot.active = false;
    }

    private createPanel() {
        console.log('[TaskAchievementPanel] 创建任务面板');
        
        this.panelNode = new Node('TaskAchievementPanel');
        this.panelNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(this.panelNode);
        
        this.panelNode.setPosition(new Vec3(0, 0, 0));
        
        const panelTransform = this.panelNode.addComponent(UITransform);
        panelTransform.setContentSize(new Size(600, 500));
        panelTransform.setAnchorPoint(0.5, 0.5);
        
        const panelSprite = this.panelNode.addComponent(Sprite);
        panelSprite.color = new Color(50, 50, 80, 240);
        panelSprite.type = Sprite.Type.SIMPLE;
        
        this.createTitle();
        this.createTabButtons();
        this.createContentAreas();
        this.createCloseButton();
        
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
        const taskTabNode = new Node('TaskTab');
        taskTabNode.layer = Layers.Enum.UI_2D;
        this.panelNode.addChild(taskTabNode);
        
        taskTabNode.setPosition(new Vec3(-120, 170, 0));
        
        const taskTabTransform = taskTabNode.addComponent(UITransform);
        taskTabTransform.setContentSize(new Size(120, 40));
        taskTabTransform.setAnchorPoint(0.5, 0.5);
        
        const taskTabSprite = taskTabNode.addComponent(Sprite);
        taskTabSprite.color = new Color(100, 150, 255, 255);
        taskTabSprite.type = Sprite.Type.SIMPLE;
        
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
        
        const achievementTabNode = new Node('AchievementTab');
        achievementTabNode.layer = Layers.Enum.UI_2D;
        this.panelNode.addChild(achievementTabNode);
        
        achievementTabNode.setPosition(new Vec3(120, 170, 0));
        
        const achievementTabTransform = achievementTabNode.addComponent(UITransform);
        achievementTabTransform.setContentSize(new Size(120, 40));
        achievementTabTransform.setAnchorPoint(0.5, 0.5);
        
        const achievementTabSprite = achievementTabNode.addComponent(Sprite);
        achievementTabSprite.color = new Color(80, 80, 120, 255);
        achievementTabSprite.type = Sprite.Type.SIMPLE;
        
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
        const taskContainer = new Node('TaskContent');
        taskContainer.layer = Layers.Enum.UI_2D;
        this.panelNode.addChild(taskContainer);
        
        taskContainer.setPosition(new Vec3(0, -30, 0));
        
        const taskContainerTransform = taskContainer.addComponent(UITransform);
        taskContainerTransform.setContentSize(new Size(560, 320));
        taskContainerTransform.setAnchorPoint(0.5, 0.5);
        
        const taskContainerSprite = taskContainer.addComponent(Sprite);
        taskContainerSprite.color = new Color(30, 30, 50, 255);
        taskContainerSprite.type = Sprite.Type.SIMPLE;
        
        this.taskContentNode = taskContainer;
        
        const achievementContainer = new Node('AchievementContent');
        achievementContainer.layer = Layers.Enum.UI_2D;
        this.panelNode.addChild(achievementContainer);
        
        achievementContainer.setPosition(new Vec3(0, -30, 0));
        
        const achievementContainerTransform = achievementContainer.addComponent(UITransform);
        achievementContainerTransform.setContentSize(new Size(560, 320));
        achievementContainerTransform.setAnchorPoint(0.5, 0.5);
        
        const achievementContainerSprite = achievementContainer.addComponent(Sprite);
        achievementContainerSprite.color = new Color(30, 30, 50, 255);
        achievementContainerSprite.type = Sprite.Type.SIMPLE;
        
        this.achievementContentNode = achievementContainer;
        this.achievementContentNode.active = false;
    }

    private createCloseButton() {
        const closeButtonNode = new Node('CloseButton');
        closeButtonNode.layer = Layers.Enum.UI_2D;
        this.panelNode.addChild(closeButtonNode);
        
        closeButtonNode.setPosition(new Vec3(260, 220, 0));
        
        const closeTransform = closeButtonNode.addComponent(UITransform);
        closeTransform.setContentSize(new Size(40, 40));
        closeTransform.setAnchorPoint(0.5, 0.5);
        
        const closeSprite = closeButtonNode.addComponent(Sprite);
        closeSprite.color = new Color(200, 80, 80, 255);
        closeSprite.type = Sprite.Type.SIMPLE;
        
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
        
        if (this.panelNode) {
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
        if (this.panelNode) {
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
        const itemNode = new Node(`TaskItem_${task.id}`);
        itemNode.layer = Layers.Enum.UI_2D;
        this.taskContentNode.addChild(itemNode);
        
        const yOffset = 120 - index * 80;
        itemNode.setPosition(new Vec3(0, yOffset, 0));
        
        const itemTransform = itemNode.addComponent(UITransform);
        itemTransform.setContentSize(new Size(540, 70));
        itemTransform.setAnchorPoint(0.5, 0.5);
        
        const itemSprite = itemNode.addComponent(Sprite);
        itemSprite.color = new Color(60, 60, 100, 255);
        itemSprite.type = Sprite.Type.SIMPLE;
        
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
            const claimButtonNode = new Node('ClaimButton');
            claimButtonNode.layer = Layers.Enum.UI_2D;
            itemNode.addChild(claimButtonNode);
            claimButtonNode.setPosition(new Vec3(230, 0, 0));
            
            const claimTransform = claimButtonNode.addComponent(UITransform);
            claimTransform.setContentSize(new Size(70, 35));
            claimTransform.setAnchorPoint(0.5, 0.5);
            
            const claimSprite = claimButtonNode.addComponent(Sprite);
            claimSprite.color = new Color(50, 180, 80, 255);
            claimSprite.type = Sprite.Type.SIMPLE;
            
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
        const itemNode = new Node(`AchievementItem_${achievement.id}`);
        itemNode.layer = Layers.Enum.UI_2D;
        this.achievementContentNode.addChild(itemNode);
        
        const yOffset = 120 - index * 80;
        itemNode.setPosition(new Vec3(0, yOffset, 0));
        
        const itemTransform = itemNode.addComponent(UITransform);
        itemTransform.setContentSize(new Size(540, 70));
        itemTransform.setAnchorPoint(0.5, 0.5);
        
        const itemSprite = itemNode.addComponent(Sprite);
        itemSprite.color = achievement.unlocked 
            ? new Color(50, 100, 80, 255) 
            : new Color(60, 60, 80, 255);
        itemSprite.type = Sprite.Type.SIMPLE;
        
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
