import { _decorator, Component, Node, Label, Button, Color, Vec3, tween, UIOpacity, Sprite } from 'cc';
import { taskAchievementManager, TaskData, AchievementData, TaskStatus } from './TaskAchievement';

const { ccclass, property } = _decorator;

@ccclass('TaskAchievementUI')
export class TaskAchievementUI extends Component {
    @property({ type: Node })
    taskPanel: Node = null;

    @property({ type: Node })
    achievementPanel: Node = null;

    @property({ type: Node })
    taskListContent: Node = null;

    @property({ type: Node })
    achievementListContent: Node = null;

    @property({ type: Node })
    taskItemPrefab: Node = null;

    @property({ type: Node })
    achievementItemPrefab: Node = null;

    @property({ type: Button })
    taskTabButton: Button = null;

    @property({ type: Button })
    achievementTabButton: Button = null;

    @property({ type: Button })
    closeButton: Button = null;

    private isShowing: boolean = false;

    onLoad() {
        if (this.taskTabButton) {
            this.taskTabButton.node.on(Node.EventType.TOUCH_START, this.onTaskTabClick, this);
        }
        if (this.achievementTabButton) {
            this.achievementTabButton.node.on(Node.EventType.TOUCH_START, this.onAchievementTabClick, this);
        }
        if (this.closeButton) {
            this.closeButton.node.on(Node.EventType.TOUCH_START, this.onCloseClick, this);
        }

        this.hide();
    }

    show() {
        this.isShowing = true;
        this.node.active = true;
        
        const uiOpacity = this.node.getComponent(UIOpacity) || this.node.addComponent(UIOpacity);
        uiOpacity.opacity = 0;
        
        tween(uiOpacity)
            .to(0.2, { opacity: 255 })
            .start();

        this.onTaskTabClick();
    }

    hide() {
        this.isShowing = false;
        this.node.active = false;
    }

    toggle() {
        if (this.isShowing) {
            this.hide();
        } else {
            this.show();
        }
    }

    onTaskTabClick() {
        if (this.taskPanel) {
            this.taskPanel.active = true;
        }
        if (this.achievementPanel) {
            this.achievementPanel.active = false;
        }

        this.updateTabButtonStyle(true);
        this.refreshTaskList();
    }

    onAchievementTabClick() {
        if (this.taskPanel) {
            this.taskPanel.active = false;
        }
        if (this.achievementPanel) {
            this.achievementPanel.active = true;
        }

        this.updateTabButtonStyle(false);
        this.refreshAchievementList();
    }

    updateTabButtonStyle(isTaskSelected: boolean) {
        if (this.taskTabButton) {
            const label = this.taskTabButton.node.getComponentInChildren(Label);
            if (label) {
                label.color = isTaskSelected ? new Color(255, 200, 50, 255) : new Color(150, 150, 150, 255);
            }
        }
        if (this.achievementTabButton) {
            const label = this.achievementTabButton.node.getComponentInChildren(Label);
            if (label) {
                label.color = !isTaskSelected ? new Color(255, 200, 50, 255) : new Color(150, 150, 150, 255);
            }
        }
    }

    refreshTaskList() {
        if (!this.taskListContent) return;

        this.taskListContent.removeAllChildren();

        const tasks = taskAchievementManager.getDailyTasks();
        console.log('[TaskAchievementUI] 刷新任务列表，任务数量:', tasks.length);

        tasks.forEach((task, index) => {
            this.createTaskItem(task, index);
        });
    }

    createTaskItem(task: TaskData, index: number) {
        if (!this.taskItemPrefab || !this.taskListContent) return;

        const itemNode = this.taskItemPrefab.clone();
        itemNode.active = true;
        this.taskListContent.addChild(itemNode);

        itemNode.setPosition(new Vec3(0, -index * 80, 0));

        const nameLabel = itemNode.getChildByName('NameLabel')?.getComponent(Label);
        const descLabel = itemNode.getChildByName('DescLabel')?.getComponent(Label);
        const progressLabel = itemNode.getChildByName('ProgressLabel')?.getComponent(Label);
        const rewardLabel = itemNode.getChildByName('RewardLabel')?.getComponent(Label);
        const statusLabel = itemNode.getChildByName('StatusLabel')?.getComponent(Label);
        const claimButton = itemNode.getChildByName('ClaimButton')?.getComponent(Button);

        if (nameLabel) {
            nameLabel.string = task.name;
        }
        if (descLabel) {
            descLabel.string = task.description;
        }
        if (progressLabel) {
            progressLabel.string = `${task.progress.current}/${task.progress.target}`;
        }
        if (rewardLabel) {
            rewardLabel.string = `奖励: ${task.reward}`;
        }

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

        if (statusLabel) {
            statusLabel.string = statusText;
            statusLabel.node.active = !showClaimButton;
        }

        if (claimButton) {
            claimButton.node.active = showClaimButton;
            if (showClaimButton) {
                claimButton.node.on(Node.EventType.TOUCH_START, () => {
                    this.onClaimReward(task.id);
                }, this);
            }
        }
    }

    onClaimReward(taskId: string) {
        const success = taskAchievementManager.claimTaskReward(taskId);
        if (success) {
            console.log('[TaskAchievementUI] 领取奖励成功');
            this.refreshTaskList();
        }
    }

    refreshAchievementList() {
        if (!this.achievementListContent) return;

        this.achievementListContent.removeAllChildren();

        const achievements = taskAchievementManager.getAchievements();
        console.log('[TaskAchievementUI] 刷新成就列表，成就数量:', achievements.length);

        achievements.forEach((achievement, index) => {
            this.createAchievementItem(achievement, index);
        });
    }

    createAchievementItem(achievement: AchievementData, index: number) {
        if (!this.achievementItemPrefab || !this.achievementListContent) return;

        const itemNode = this.achievementItemPrefab.clone();
        itemNode.active = true;
        this.achievementListContent.addChild(itemNode);

        itemNode.setPosition(new Vec3(0, -index * 80, 0));

        const nameLabel = itemNode.getChildByName('NameLabel')?.getComponent(Label);
        const descLabel = itemNode.getChildByName('DescLabel')?.getComponent(Label);
        const progressLabel = itemNode.getChildByName('ProgressLabel')?.getComponent(Label);
        const statusLabel = itemNode.getChildByName('StatusLabel')?.getComponent(Label);

        let currentProgress = 0;
        if (achievement.eventType === 'harvest_crop') {
            currentProgress = taskAchievementManager.getTotalHarvestCount();
        } else if (achievement.eventType === 'weed') {
            currentProgress = taskAchievementManager.getTotalWeedCount();
        }

        if (nameLabel) {
            nameLabel.string = achievement.name;
        }
        if (descLabel) {
            descLabel.string = achievement.description;
        }
        if (progressLabel) {
            progressLabel.string = `${Math.min(currentProgress, achievement.targetCount)}/${achievement.targetCount}`;
        }
        if (statusLabel) {
            statusLabel.string = achievement.unlocked ? '已解锁' : '未解锁';
            statusLabel.color = achievement.unlocked ? new Color(50, 200, 50, 255) : new Color(150, 150, 150, 255);
        }
    }

    onCloseClick() {
        this.hide();
    }

    refresh() {
        if (this.taskPanel && this.taskPanel.active) {
            this.refreshTaskList();
        }
        if (this.achievementPanel && this.achievementPanel.active) {
            this.refreshAchievementList();
        }
    }
}
