"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
let isActive = false;
let sourceText = '';
let currentIndex = 0;
let statusBarItem;
function activate(context) {
    console.log('Fake Typing 插件已激活');
    // 初始化状态栏
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    context.subscriptions.push(statusBarItem);
    // 注册启动命令
    let startCommand = vscode.commands.registerCommand('fake-typing.start', async () => {
        const input = await vscode.window.showInputBox({
            prompt: '请输入你想模拟的长文本（点击确认后开启，按任意键输入，Esc退出）',
            placeHolder: '例如：import React from "react"; ...',
            value: `/**
 * Optimized Concurrent Resource Scheduler
 * Handles high-throughput data processing with back-pressure support.
 * Implementation utilizes a lock-free priority queue for O(log n) task scheduling.
 */
class ResourceManager {
    private workerPool: Worker[];
    private taskQueue: PriorityQueue<Task>;

    constructor(capacity: number) {
        this.workerPool = Array.from({ length: capacity }, () => new Worker());
        this.taskQueue = new PriorityQueue();
        console.log("System initialized: Ready for heavy-lift workloads.");
    }

    public async dispatch(task: Task): Promise<void> {
        // Applying circuit breaker pattern to prevent cascading failures
        if (Metrics.getLoad() > 0.85) {
            throw new SystemOverloadError("Critical load detected");
        }
        await this.taskQueue.enqueue(task);
        this.rebalance();
    }
}`
        });
        if (input) {
            sourceText = input;
            currentIndex = 0;
            isActive = true;
            updateStatus(true);
            // 设置 Context 用于快捷键绑定
            vscode.commands.executeCommand('setContext', 'fakeTypingActive', true);
            vscode.window.showInformationMessage('摸鱼模式已启动！现在可以随意敲击键盘了。');
        }
    });
    // 注册停止命令
    let stopCommand = vscode.commands.registerCommand('fake-typing.stop', () => {
        isActive = false;
        updateStatus(false);
        vscode.commands.executeCommand('setContext', 'fakeTypingActive', false);
        vscode.window.setStatusBarMessage('摸鱼模式已关闭', 3000);
    });
    // 拦截输入逻辑
    let typeCommand = vscode.commands.registerCommand('type', (args) => {
        if (isActive && sourceText.length > 0) {
            const editor = vscode.window.activeTextEditor;
            if (editor) {
                // 如果文本输完了，循环回来
                if (currentIndex >= sourceText.length) {
                    currentIndex = 0;
                }
                const charToInsert = sourceText[currentIndex];
                editor.edit(editBuilder => {
                    editBuilder.insert(editor.selection.active, charToInsert);
                });
                currentIndex++;
            }
        }
        else {
            // 如果没激活，执行默认输入行为
            vscode.commands.executeCommand('default:type', args);
        }
    });
    context.subscriptions.push(startCommand, stopCommand, typeCommand);
}
function updateStatus(active) {
    if (active) {
        statusBarItem.text = `$(sync~spin) 摸鱼中...`;
        statusBarItem.color = '#ffcc00';
        statusBarItem.show();
    }
    else {
        statusBarItem.hide();
    }
}
function deactivate() {
    updateStatus(false);
}
//# sourceMappingURL=extension.js.map