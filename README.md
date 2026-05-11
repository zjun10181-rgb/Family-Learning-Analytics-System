# 家庭学习记录系统

基于腾讯云 CloudBase 的全栈应用，支持自动化部署。

## 项目架构

```
├── src/                    # React 前端源码
│   ├── api/               # CloudBase API 调用封装
│   ├── pages/             # 页面组件
│   └── styles/            # 样式文件
├── functions/             # 云函数目录
│   ├── login/            # 登录云函数
│   ├── addRecord/        # 添加记录云函数
│   ├── getRecords/        # 获取记录云函数
│   └── initDb/           # 数据库初始化云函数
├── cloudbaserc.json       # CloudBase 部署配置
└── package.json          # 项目依赖
```

## 技术栈

- **前端**: React 18 + Vite + Tailwind CSS + Vant UI
- **后端**: 腾讯云 CloudBase 云函数 (Node.js)
- **数据库**: 腾讯云 CloudBase 云数据库 (MongoDB)
- **部署**: CloudBase CLI

## 快速开始

### 1. 环境准备

1. 安装 Node.js (>= 16)
2. 安装 CloudBase CLI:
   ```bash
   npm install -g @cloudbase/cli
   ```

3. 登录腾讯云账号:
   ```bash
   tcb login
   ```

### 2. 配置项目

1. 复制环境变量配置文件:
   ```bash
   cp .env.example .env
   ```

2. 修改 `.env` 文件，填入您的 CloudBase 环境 ID:
   ```
   VITE_CLOUDBASE_ENV_ID=your-environment-id
   ```

3. 修改 `cloudbaserc.json` 中的 `envId`:
   ```json
   {
     "envId": "your-environment-id"
   }
   ```

### 3. 安装依赖

```bash
npm install
```

### 4. 初始化数据库

```bash
# 使用 CloudBase CLI 调用初始化函数
tcb fn invoke initDb --params '{}'
```

初始化后会创建以下测试账号:

| 用户名 | 密码 | 角色 | 显示名称 |
|--------|------|------|----------|
| student1 | 123456 | student | 小明 |
| student2 | 123456 | student | 小红 |
| parent1 | 123456 | parent | 家长张 |

### 5. 一键部署

```bash
npm run deploy
```

此命令会自动完成以下操作:
1. 构建 React 前端代码 (`npm run build`)
2. 打包并上传云函数
3. 部署前端静态文件到云托管
4. 生成访问域名

## 分步部署（可选）

如果一键部署失败，可按以下步骤手动部署:

### 步骤 1: 构建前端

```bash
npm run build
```

### 步骤 2: 部署云函数

```bash
# 部署所有云函数
tcb fn deploy --force

# 或部署单个云函数
tcb fn deploy login --force
tcb fn deploy addRecord --force
tcb fn deploy getRecords --force
```

### 步骤 3: 部署静态网站

```bash
tcb hosting deploy dist -e your-environment-id
```

## 数据库设计

### users 集合 (用户表)

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | ObjectId | 用户唯一标识 |
| username | String | 用户名（唯一）|
| password | String | 密码 |
| role | String | 角色: 'student' 或 'parent' |
| display_name | String | 显示名称 |

### learning_records 集合 (学习记录表)

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | ObjectId | 记录唯一标识 |
| user_id | String | 关联用户 ID |
| date | Date | 学习日期 |
| subject | String | 科目 |
| topic | String | 课程主题 |
| note | String | 课堂笔记 |
| unknown_word | String | 生词记录 |
| photos | Array | 图片附件 |
| create_time | Number | 创建时间戳 |

## 科目配置

| 科目代码 | 颜色 | 说明 |
|----------|------|------|
| SJ | 红色 (#ee0a24) | 社会学科 |
| Language | 绿色 (#07c160) | 语言 |
| Spelling | 蓝色 (#1989fa) | 拼写 |
| Science | 紫色 (#7232dd) | 科学 |
| History | 橙色 (#ff976a) | 历史 |
| Arithmetic | 青色 (#00ffff) | 算术 |
| Writing | 粉色 (#ff4d6a) | 写作 |

## 功能说明

### 学生端

- 录入每日学习记录
- 选择科目、填写课程主题、课堂笔记和生词
- 上传学习图片

### 家长端

- 查看所有学生的学习记录
- 按科目和日期筛选
- 查看记录详情
- 统计学习数据

## 常见问题

### Q: 云函数调用失败?

检查以下几点:
1. `.env` 文件中的 `VITE_CLOUDBASE_ENV_ID` 是否正确
2. 云函数是否已部署
3. 云数据库集合是否已创建

### Q: 如何添加新用户?

可以通过以下方式:
1. 在腾讯云控制台手动添加
2. 修改 `initDb.js` 中的测试用户数据后重新执行初始化

### Q: 图片上传功能如何使用?

需要配置云存储:
1. 在腾讯云 CloudBase 控制台开启云存储
2. 配置存储权限允许云函数访问

## License

MIT
