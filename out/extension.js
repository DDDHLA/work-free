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
const path = __importStar(require("path"));
let isActive = false;
let sourceText = '';
let currentIndex = 0;
let currentEntryName = '';
let typingStep = 1;
let statusBarItem;
function activate(context) {
    console.log('Fake Typing 插件已激活');
    // 初始化状态栏
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    context.subscriptions.push(statusBarItem);
    // 数据管理逻辑
    const getEntries = () => {
        return context.globalState.get('typingEntries', []);
    };
    const saveEntries = async (entries) => {
        await context.globalState.update('typingEntries', entries);
        typingProvider.refresh();
    };
    // 树视图数据提供者
    class TypingProvider {
        _onDidChangeTreeData = new vscode.EventEmitter();
        onDidChangeTreeData = this._onDidChangeTreeData.event;
        view;
        setView(view) {
            this.view = view;
        }
        refresh() {
            this._onDidChangeTreeData.fire();
        }
        getTreeItem(element) {
            return element;
        }
        getChildren(element) {
            const entries = getEntries();
            return Promise.resolve(entries.map(e => new TypingItem(e.name, e.text)));
        }
        select(name) {
            const entries = getEntries();
            const entry = entries.find(e => e.name === name);
            if (entry && this.view) {
                const item = new TypingItem(entry.name, entry.text);
                this.view.reveal(item, { select: true, focus: true });
            }
        }
    }
    class TypingItem extends vscode.TreeItem {
        label;
        content;
        constructor(label, content) {
            super(label, vscode.TreeItemCollapsibleState.None);
            this.label = label;
            this.content = content;
            this.tooltip = `内容预览: ${this.content.substring(0, 50)}...`;
            this.contextValue = 'typingEntry';
            // 添加 id 属性以支持 reveal
            this.id = label;
            this.command = {
                command: 'fake-typing.selectEntry',
                title: '选择此文本',
                arguments: [this]
            };
        }
    }
    const typingProvider = new TypingProvider();
    const treeView = vscode.window.createTreeView('fake-typing-list', {
        treeDataProvider: typingProvider,
        showCollapseAll: true
    });
    typingProvider.setView(treeView);
    // 内部存储所有生成的 TypingItem，以便引用
    let treeItems = [];
    // 修改 getChildren 捕获生成的 items
    const originalGetChildren = typingProvider.getChildren.bind(typingProvider);
    typingProvider.getChildren = async (element) => {
        const items = await originalGetChildren(element);
        if (!element) {
            treeItems = items;
        }
        return items;
    };
    // 重新实现 select 方法，使用捕获到的对象
    typingProvider.select = (name) => {
        const targetItem = treeItems.find(item => item.label === name);
        if (targetItem && treeView.visible) {
            treeView.reveal(targetItem, { select: true, focus: true, expand: true });
        }
    };
    // --- 命令注册 ---
    // 1. 手动添加文本
    let addEntryCommand = vscode.commands.registerCommand('fake-typing.addEntry', async () => {
        const name = await vscode.window.showInputBox({ prompt: '给这段文本起个名字' });
        if (!name)
            return;
        const text = await vscode.window.showInputBox({
            prompt: `输入“${name}”的具体内容`,
            placeHolder: '在这里粘贴长文本...'
        });
        if (!text)
            return;
        const entries = getEntries();
        entries.push({ name, text });
        await saveEntries(entries);
        vscode.window.showInformationMessage(`已保存剧本：${name}`);
    });
    // 2. 从 TXT 文件导入
    let uploadTxtCommand = vscode.commands.registerCommand('fake-typing.uploadTxt', async () => {
        const fileUri = await vscode.window.showOpenDialog({
            canSelectMany: false,
            openLabel: '导入 TXT 剧本',
            filters: { 'Text Files': ['txt'] }
        });
        if (fileUri && fileUri[0]) {
            try {
                const uint8Array = await vscode.workspace.fs.readFile(fileUri[0]);
                const content = Buffer.from(uint8Array).toString('utf8');
                const fileName = path.basename(fileUri[0].fsPath, '.txt');
                const entries = getEntries();
                entries.push({ name: fileName, text: content });
                await saveEntries(entries);
                vscode.window.showInformationMessage(`成功从文件导入剧本：${fileName}`);
            }
            catch (error) {
                vscode.window.showErrorMessage('读取文件失败: ' + error);
            }
        }
    });
    // 3. 设置打字步长
    let setStepCommand = vscode.commands.registerCommand('fake-typing.setStep', async () => {
        const result = await vscode.window.showInputBox({
            prompt: '设置打字速度 (每次按键输出的字符数)',
            value: typingStep.toString(),
            validateInput: text => isNaN(Number(text)) || Number(text) <= 0 ? '请输入正整数' : null
        });
        if (result) {
            typingStep = parseInt(result);
            vscode.window.showInformationMessage(`打字速度已设置为：每按一次键输出 ${typingStep} 个字符`);
        }
    });
    // 4. 删除文本
    let deleteEntryCommand = vscode.commands.registerCommand('fake-typing.deleteEntry', async (item) => {
        const entries = getEntries().filter(e => e.name !== item.label);
        await saveEntries(entries);
    });
    // 5. 刷新
    let refreshCommand = vscode.commands.registerCommand('fake-typing.refreshEntry', () => {
        typingProvider.refresh();
    });
    // 6. 选择剧本
    let selectEntryCommand = vscode.commands.registerCommand('fake-typing.selectEntry', (item) => {
        sourceText = item.content;
        currentEntryName = item.label;
        currentIndex = 0;
        isActive = true;
        updateStatus(true);
        vscode.commands.executeCommand('setContext', 'fakeTypingActive', true);
        vscode.window.showInformationMessage(`摸鱼模式就绪！当前剧本：${item.label} (速度: ${typingStep})`);
    });
    // 7. 停止命令
    let stopCommand = vscode.commands.registerCommand('fake-typing.stop', () => {
        isActive = false;
        updateStatus(false);
        vscode.commands.executeCommand('setContext', 'fakeTypingActive', false);
        vscode.window.setStatusBarMessage('摸鱼模式已关闭', 3000);
    });
    // 8. 拦截输入逻辑 (核心)
    let typeCommand = vscode.commands.registerCommand('type', async (args) => {
        if (isActive && sourceText.length > 0) {
            const editor = vscode.window.activeTextEditor;
            if (editor) {
                // 如果当前剧本打完了，寻找下一个
                if (currentIndex >= sourceText.length) {
                    const entries = getEntries();
                    const curIdx = entries.findIndex(e => e.name === currentEntryName);
                    if (curIdx < entries.length - 1) {
                        // 还有下一段，切换并提示
                        const nextEntry = entries[curIdx + 1];
                        sourceText = nextEntry.text;
                        currentEntryName = nextEntry.name;
                        currentIndex = 0;
                        // 自动同步侧边栏选中状态
                        typingProvider.select(nextEntry.name);
                        vscode.window.showInformationMessage(`[Fake Typing] 已自动切换至下一段：${nextEntry.name}`);
                    }
                    else {
                        // 已经是最后一段
                        isActive = false;
                        updateStatus(false);
                        vscode.commands.executeCommand('setContext', 'fakeTypingActive', false);
                        vscode.window.showInformationMessage('恭喜！所有剧本已全部输出完毕，摸鱼结束。');
                        return;
                    }
                }
                // 按步长输出字符
                let textToInsert = '';
                for (let i = 0; i < typingStep; i++) {
                    const char = sourceText[currentIndex + i];
                    if (char) {
                        textToInsert += char;
                    }
                }
                if (textToInsert) {
                    await editor.edit(editBuilder => {
                        editBuilder.insert(editor.selection.active, textToInsert);
                    });
                    editor.revealRange(new vscode.Range(editor.selection.active, editor.selection.active));
                    currentIndex += textToInsert.length;
                }
            }
        }
        else {
            await vscode.commands.executeCommand('default:type', args);
        }
    });
    context.subscriptions.push(addEntryCommand, uploadTxtCommand, setStepCommand, deleteEntryCommand, refreshCommand, selectEntryCommand, stopCommand, typeCommand);
}
function updateStatus(active) {
    if (active) {
        statusBarItem.text = `$(sync~spin) 摸鱼中... (速:${typingStep})`;
        statusBarItem.color = '#ffcc00';
        statusBarItem.show();
    }
    else {
        statusBarItem.hide();
    }
}
function deactivate() { }
//# sourceMappingURL=extension.js.map