import { _decorator, Component, Node, Button, Label, Color } from 'cc';
import { TaskAchievementUI } from './TaskAchievementUI';
import { taskAchievementManager, TaskStatus } from './TaskAchievement';

const { ccclass, property } = _decorator;

@ccclass('TaskAchievementButton')
export class TaskAchievementButton extends Component {
    @property({ type: TaskAchievementUI })
    taskAchievementUI: TaskAchievementUI = null;

    @property({ type: Node })
    notificationDot: Node = null;

    private checkTimer: number = 0;
    private checkInterval: number = 5;

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.onClick, this);
        this.checkForNotifications();
    }

    update(deltaTime: number) {
        this.checkTimer += deltaTime;
        if (this.checkTimer >= this.checkInterval) {
            this.checkTimer = 0;
            this.checkForNotifications();
        }
    }

    onClick() {
        console.log('[TaskAchievementButton] 点击了任务成就按钮');
        
        if (this.taskAchievementUI) {
            this.taskAchievementUI.toggle();
            if (this.taskAchievementUI.isShowing) {
                this.taskAchievementUI.refresh();
            }
        } else {
            console.warn('[TaskAchievementButton] 任务成就UI未设置');
        }
    }

    checkForNotifications() {
        if (!this.notificationDot) return;

        const tasks = taskAchievementManager.getDailyTasks();
        const hasClaimableTask = tasks.some(task => task.status === TaskStatus.Completed);

        this.notificationDot.active = hasClaimableTask;
    }
}
