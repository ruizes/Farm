import { _decorator, sys } from 'cc';
const { ccclass } = _decorator;

export enum TaskType {
    Daily = 1,
    Weekly = 2,
    Achievement = 3,
}

export enum TaskStatus {
    InProgress = 0,
    Completed = 1,
    Claimed = 2,
}

export enum EventType {
    HarvestCrop = 'harvest_crop',
    Weed = 'weed',
    PlantCrop = 'plant_crop',
    WaterCrop = 'water_crop',
    ExtendLand = 'extend_land',
}

export interface TaskProgress {
    current: number;
    target: number;
}

export interface TaskData {
    id: string;
    type: TaskType;
    name: string;
    description: string;
    reward: number;
    progress: TaskProgress;
    status: TaskStatus;
    eventType: EventType;
    targetCount: number;
    lastResetDate?: string;
}

export interface AchievementData {
    id: string;
    name: string;
    description: string;
    eventType: EventType;
    targetCount: number;
    unlocked: boolean;
    unlockedDate?: string;
}

const TASK_STORAGE_KEY = 'farm_tasks';
const ACHIEVEMENT_STORAGE_KEY = 'farm_achievements';
const TOTAL_HARVEST_KEY = 'farm_total_harvest';
const TOTAL_WEED_KEY = 'farm_total_weed';

@ccclass('TaskAchievementManager')
export class TaskAchievementManager {
    private static instance: TaskAchievementManager = null;

    private tasks: Map<string, TaskData> = new Map();
    private achievements: Map<string, AchievementData> = new Map();

    private totalHarvestCount: number = 0;
    private totalWeedCount: number = 0;

    public static getInstance(): TaskAchievementManager {
        if (!TaskAchievementManager.instance) {
            TaskAchievementManager.instance = new TaskAchievementManager();
        }
        return TaskAchievementManager.instance;
    }

    constructor() {
        this.loadData();
        this.initializeDefaultTasks();
        this.initializeDefaultAchievements();
    }

    private getTodayDateString(): string {
        const today = new Date();
        return `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    }

    private loadData(): void {
        const tasksData = sys.localStorage.getItem(TASK_STORAGE_KEY);
        if (tasksData) {
            const tasksArray = JSON.parse(tasksData);
            tasksArray.forEach((task: TaskData) => {
                this.tasks.set(task.id, task);
            });
        }

        const achievementsData = sys.localStorage.getItem(ACHIEVEMENT_STORAGE_KEY);
        if (achievementsData) {
            const achievementsArray = JSON.parse(achievementsData);
            achievementsArray.forEach((achievement: AchievementData) => {
                this.achievements.set(achievement.id, achievement);
            });
        }

        const harvestCount = sys.localStorage.getItem(TOTAL_HARVEST_KEY);
        if (harvestCount) {
            this.totalHarvestCount = parseInt(harvestCount, 10);
        }

        const weedCount = sys.localStorage.getItem(TOTAL_WEED_KEY);
        if (weedCount) {
            this.totalWeedCount = parseInt(weedCount, 10);
        }
    }

    private saveData(): void {
        const tasksArray = Array.from(this.tasks.values());
        sys.localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasksArray));

        const achievementsArray = Array.from(this.achievements.values());
        sys.localStorage.setItem(ACHIEVEMENT_STORAGE_KEY, JSON.stringify(achievementsArray));

        sys.localStorage.setItem(TOTAL_HARVEST_KEY, this.totalHarvestCount.toString());
        sys.localStorage.setItem(TOTAL_WEED_KEY, this.totalWeedCount.toString());
    }

    private initializeDefaultTasks(): void {
        const today = this.getTodayDateString();

        const dailyWeedTask: TaskData = {
            id: 'daily_weed_001',
            type: TaskType.Daily,
            name: '每日除草',
            description: '今日除草3次',
            reward: 10,
            progress: { current: 0, target: 3 },
            status: TaskStatus.InProgress,
            eventType: EventType.Weed,
            targetCount: 3,
            lastResetDate: today,
        };

        const dailyHarvestTask: TaskData = {
            id: 'daily_harvest_001',
            type: TaskType.Daily,
            name: '每日收获',
            description: '今日收获5个作物',
            reward: 15,
            progress: { current: 0, target: 5 },
            status: TaskStatus.InProgress,
            eventType: EventType.HarvestCrop,
            targetCount: 5,
            lastResetDate: today,
        };

        this.checkAndResetDailyTask(dailyWeedTask);
        this.checkAndResetDailyTask(dailyHarvestTask);
    }

    private checkAndResetDailyTask(defaultTask: TaskData): void {
        const today = this.getTodayDateString();
        const existingTask = this.tasks.get(defaultTask.id);

        if (!existingTask) {
            this.tasks.set(defaultTask.id, defaultTask);
        } else if (existingTask.lastResetDate !== today) {
            existingTask.progress.current = 0;
            existingTask.status = TaskStatus.InProgress;
            existingTask.lastResetDate = today;
            this.tasks.set(defaultTask.id, existingTask);
        }
    }

    private initializeDefaultAchievements(): void {
        const defaultAchievements: AchievementData[] = [
            {
                id: 'achievement_harvest_10',
                name: '初级农场主',
                description: '累计收获10个作物',
                eventType: EventType.HarvestCrop,
                targetCount: 10,
                unlocked: false,
            },
            {
                id: 'achievement_harvest_50',
                name: '中级农场主',
                description: '累计收获50个作物',
                eventType: EventType.HarvestCrop,
                targetCount: 50,
                unlocked: false,
            },
            {
                id: 'achievement_harvest_100',
                name: '高级农场主',
                description: '累计收获100个作物',
                eventType: EventType.HarvestCrop,
                targetCount: 100,
                unlocked: false,
            },
            {
                id: 'achievement_weed_20',
                name: '勤劳的园丁',
                description: '累计除草20次',
                eventType: EventType.Weed,
                targetCount: 20,
                unlocked: false,
            },
        ];

        defaultAchievements.forEach((achievement) => {
            if (!this.achievements.has(achievement.id)) {
                this.achievements.set(achievement.id, achievement);
            }
        });
    }

    public reportEvent(eventType: EventType, count: number = 1): void {
        console.log(`[TaskAchievement] 报告事件: ${eventType}, 数量: ${count}`);

        if (eventType === EventType.HarvestCrop) {
            this.totalHarvestCount += count;
        } else if (eventType === EventType.Weed) {
            this.totalWeedCount += count;
        }

        this.tasks.forEach((task, taskId) => {
            if (task.eventType === eventType && task.status === TaskStatus.InProgress) {
                task.progress.current += count;
                if (task.progress.current >= task.progress.target) {
                    task.progress.current = task.progress.target;
                    task.status = TaskStatus.Completed;
                    console.log(`[TaskAchievement] 任务完成: ${task.name}`);
                }
                this.tasks.set(taskId, task);
            }
        });

        this.achievements.forEach((achievement, achievementId) => {
            if (!achievement.unlocked && achievement.eventType === eventType) {
                let totalCount = 0;
                if (eventType === EventType.HarvestCrop) {
                    totalCount = this.totalHarvestCount;
                } else if (eventType === EventType.Weed) {
                    totalCount = this.totalWeedCount;
                }

                if (totalCount >= achievement.targetCount) {
                    achievement.unlocked = true;
                    achievement.unlockedDate = this.getTodayDateString();
                    this.achievements.set(achievementId, achievement);
                    console.log(`[TaskAchievement] 成就解锁: ${achievement.name}`);
                }
            }
        });

        this.saveData();
    }

    public getTasks(): TaskData[] {
        return Array.from(this.tasks.values());
    }

    public getDailyTasks(): TaskData[] {
        return this.getTasks().filter((task) => task.type === TaskType.Daily);
    }

    public getAchievements(): AchievementData[] {
        return Array.from(this.achievements.values());
    }

    public getTotalHarvestCount(): number {
        return this.totalHarvestCount;
    }

    public getTotalWeedCount(): number {
        return this.totalWeedCount;
    }

    public claimTaskReward(taskId: string): boolean {
        const task = this.tasks.get(taskId);
        if (task && task.status === TaskStatus.Completed) {
            task.status = TaskStatus.Claimed;
            this.tasks.set(taskId, task);
            this.saveData();
            console.log(`[TaskAchievement] 领取任务奖励: ${task.name}, 奖励: ${task.reward}`);
            return true;
        }
        return false;
    }

    public resetAllData(): void {
        this.tasks.clear();
        this.achievements.clear();
        this.totalHarvestCount = 0;
        this.totalWeedCount = 0;
        sys.localStorage.removeItem(TASK_STORAGE_KEY);
        sys.localStorage.removeItem(ACHIEVEMENT_STORAGE_KEY);
        sys.localStorage.removeItem(TOTAL_HARVEST_KEY);
        sys.localStorage.removeItem(TOTAL_WEED_KEY);
        this.initializeDefaultTasks();
        this.initializeDefaultAchievements();
        console.log('[TaskAchievement] 所有数据已重置');
    }
}

export const taskAchievementManager = TaskAchievementManager.getInstance();
