# 七日世界 - 收容物信息系统

一个用于管理七日世界游戏中收容物、皮肤和词条的信息系统。

## 功能特性

### 核心功能
- 🔍 **收容物管理**：添加、编辑、删除收容物信息
- 🎨 **皮肤管理**：管理收容物的原始皮肤和异色皮肤
- 🔖 **词条管理**：创建和管理游戏词条
- 🌙 **夜间模式**：支持自动切换和手动切换夜间/白天模式
- 👤 **用户认证**：基于Supabase的用户登录系统

### UI/UX特性
- 响应式设计，适配不同屏幕尺寸
- 平滑的主题切换动画
- 直观的卡片式布局
- 便捷的编辑和删除功能
- 清晰的导航结构

## 技术栈

- **前端**：HTML5、CSS3、JavaScript (ES6+)
- **后端**：Supabase
- **数据库**：PostgreSQL (通过Supabase)
- **部署**：GitHub Pages
- **CI/CD**：GitHub Actions

## 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/your-username/qiri.git
cd qiri
```

### 2. 配置环境

1. 复制配置模板文件
   ```bash
   cp js/config.js.template js/config.js
   ```

2. 编辑 `js/config.js` 文件，填写你的Supabase配置
   ```javascript
   const SUPABASE_CONFIG = {
       URL: 'your-supabase-url',
       KEY: 'your-supabase-anon-key'
   };
   ```

### 3. 启动开发服务器

```bash
npx http-server -p 8080 -o
```

访问 http://localhost:8080 开始使用

## 项目结构

```
qiri/
├── css/               # 样式文件
│   └── style.css
├── js/                # JavaScript文件
│   ├── config.js      # Supabase配置（被.gitignore忽略）
│   └── script.js      # 主脚本文件
├── lib/               # 第三方库
│   └── supabase.min.js
├── assets/            # 静态资源目录
├── .github/workflows/ # GitHub Actions工作流
│   └── deploy.yml
├── index.html         # 收容物列表页
├── detail.html        # 收容物详情页
├── affix.html         # 词条管理页
├── login.html         # 登录页
├── supabase.sql       # 数据库初始化脚本
├── .gitignore        # Git忽略文件
└── README.md          # 项目说明文档
```

## 使用说明

### 1. 登录系统

- 访问 `login.html` 页面
- 使用你的Supabase账号登录

### 2. 管理收容物

- **添加收容物**：在 `index.html` 页面点击"添加收容物"按钮
- **编辑收容物**：在收容物卡片上悬停，点击编辑按钮
- **删除收容物**：在收容物卡片上悬停，点击删除按钮

### 3. 管理皮肤

- **添加皮肤**：在收容物详情页点击"添加皮肤/异色"按钮
- **编辑皮肤**：在皮肤卡片上悬停，点击编辑按钮
- **删除皮肤**：在皮肤卡片上悬停，点击删除按钮

### 4. 管理词条

- **添加词条**：在 `affix.html` 页面点击"添加词条"按钮
- **编辑词条**：在词条卡片上悬停，点击编辑按钮
- **删除词条**：在词条卡片上悬停，点击删除按钮

### 5. 切换主题

- 点击导航栏左侧的主题切换按钮
- 可以选择手动切换或跟随系统主题

## 部署说明

### GitHub Pages部署

项目已配置GitHub Actions自动部署，只需将代码推送到 `main` 分支，即可自动部署到GitHub Pages。

### 手动部署

1. 确保所有依赖已安装
2. 确保 `js/config.js` 配置正确
3. 将所有文件上传到你的Web服务器

## 开发指南

### 代码规范

- 遵循HTML、CSS、JavaScript的最佳实践
- 保持代码简洁、可读性强
- 注释重要的功能和复杂逻辑
- 保持与现有代码风格一致

### 环境变量

敏感信息如Supabase密钥应存储在 `js/config.js` 文件中，该文件已被添加到 `.gitignore`，不会被提交到Git仓库。

## 贡献

欢迎提交Issue和Pull Request来改进这个项目。

## 许可证

MIT License

## 联系方式

如有问题或建议，请通过GitHub Issues联系我们。
