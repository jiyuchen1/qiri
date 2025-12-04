// --- 配置 ---
// 从 config.js 导入 Supabase 配置
const SUPABASE_URL = SUPABASE_CONFIG.URL;
const SUPABASE_KEY = SUPABASE_CONFIG.KEY;
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- 主题管理 ---

// 初始化主题
function initTheme() {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const savedTheme = localStorage.getItem('theme');
    const autoTheme = localStorage.getItem('autoTheme') !== 'false'; // 默认自动
    
    // 设置主题
    if (autoTheme) {
        // 根据系统主题设置
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else if (savedTheme) {
        // 使用保存的主题
        document.documentElement.setAttribute('data-theme', savedTheme);
    }
    
    // 初始化自动切换开关
    const autoToggle = document.getElementById('auto-theme-toggle');
    if (autoToggle) {
        autoToggle.checked = autoTheme;
        // 控制手动切换按钮的可用性
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (themeBtn) {
            themeBtn.disabled = autoTheme;
        }
    }
}

// 切换主题
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    localStorage.setItem('autoTheme', 'false');
    
    // 更新自动切换开关状态
    const autoToggle = document.getElementById('auto-theme-toggle');
    if (autoToggle) {
        autoToggle.checked = false;
    }
    
    // 更新手动切换按钮状态
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
        themeBtn.disabled = false;
    }
}

// 切换自动主题模式
function toggleAutoTheme() {
    const autoToggle = document.getElementById('auto-theme-toggle');
    const isAuto = autoToggle.checked;
    
    localStorage.setItem('autoTheme', isAuto.toString());
    
    // 更新手动切换按钮状态
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
        themeBtn.disabled = isAuto;
    }
    
    // 如果开启自动，立即应用系统主题
    if (isAuto) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    }
}

// 监听系统主题变化
function setupSystemThemeListener() {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    mediaQuery.addEventListener('change', (e) => {
        const isAuto = localStorage.getItem('autoTheme') !== 'false';
        if (isAuto) {
            document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
        }
    });
}

// --- 工具函数 ---

// 检查登录 (现在所有页面都需要验证)
async function checkAuth() {
    const { data: { session } } = await _supabase.auth.getSession();
    return session;
}

// Modal 操作
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('open');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('open');
}

function toggleAffixMode() {
    const mode = document.querySelector('input[name="affix_mode"]:checked').value;
    document.getElementById('affix-mode-select').style.display = mode === 'select' ? 'block' : 'none';
    document.getElementById('affix-mode-create').style.display = mode === 'create' ? 'block' : 'none';
}

// 上传图片：返回文件路径 (path)
async function uploadImage(file) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
    const filePath = `${fileName}`; // 根目录下

    const { data, error } = await _supabase.storage
        .from('images')
        .upload(filePath, file);

    if (error) throw error;
    return filePath; 
}

// 获取私有图片的签名 URL (有效期 1 小时)
async function getSignedUrl(path) {
    if (!path) return 'placeholder.jpg'; // 默认图
    if (path.startsWith('http')) {
        const parts = path.split('/images/');
        if (parts.length > 1) path = parts[1];
    }

    const { data, error } = await _supabase.storage
        .from('images')
        .createSignedUrl(path, 3600);

    return error ? 'placeholder.jpg' : data.signedUrl;
}

// 粘贴板读取
async function readClipboardImage() {
    try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
            if (item.types.some(type => type.startsWith('image/'))) {
                const blob = await item.getType(item.types.find(type => type.startsWith('image/')));
                return new File([blob], "clipboard_image.png", { type: "image/png" });
            }
        }
        alert("剪贴板中没有图片");
        return null;
    } catch (err) {
        console.error(err);
        alert("无法访问剪贴板或未授权");
        return null;
    }
}

// 图片上传绑定
function setupImageUpload(fileBtnId, pasteBtnId, previewId, inputId) {
    const fileBtn = document.getElementById(fileBtnId);
    const pasteBtn = document.getElementById(pasteBtnId);
    if (!fileBtn || !pasteBtn) return;

    const handleFile = async (file) => {
        if (!file) return;
        document.getElementById(previewId).src = URL.createObjectURL(file); 
        
        try {
            const path = await uploadImage(file);
            document.getElementById(inputId).value = path;
            console.log('Upload success:', path);
        } catch (e) { 
            alert('上传失败: ' + e.message); 
            document.getElementById(previewId).src = '';
        }
    };

    fileBtn.onchange = (e) => handleFile(e.target.files[0]);
    pasteBtn.onclick = async () => {
        const file = await readClipboardImage();
        handleFile(file);
    };
}

// --- 页面逻辑路由 ---

document.addEventListener('DOMContentLoaded', async () => {
    // 初始化主题
    initTheme();
    // 设置系统主题监听
    setupSystemThemeListener();
    
    const path = window.location.pathname;
    const session = await checkAuth();
    
    // 导航栏登录状态
    const authContainer = document.getElementById('auth-container');
    const authLink = document.getElementById('auth-link');
    
    if (session) {
        // 如果有auth-container，显示账号信息
        if (authContainer) {
            authContainer.innerHTML = `
                <span style="margin-right: 1rem; color: var(--text-light); font-size: 0.9rem">${session.user.email}</span>
                <a href="#" id="auth-link" style="margin-left: 1rem;">退出登录</a>
            `;
            // 重新获取authLink并绑定事件
            const logoutLink = document.getElementById('auth-link');
            logoutLink.onclick = async (e) => {
                e.preventDefault();
                await _supabase.auth.signOut();
                window.location.reload();
            };
        } else if (authLink) {
            // 兼容旧结构
            authLink.textContent = '退出登录';
            authLink.onclick = async (e) => {
                e.preventDefault();
                await _supabase.auth.signOut();
                window.location.reload();
            };
        }
    } else {
        if (!path.includes('login.html')) {
            sessionStorage.setItem('redirect_to', window.location.href);
            window.location.href = 'login.html';
            return;
        }
    }

    // 点击 Modal 外部关闭
    window.onclick = (event) => {
        if (event.target.classList.contains('modal-overlay')) {
            event.target.classList.remove('open');
        }
    };

    if (path.includes('index.html') || path === '/') {
        initContainmentListPage(session);
    } else if (path.includes('detail.html')) {
        initContainmentDetailPage(session);
    } else if (path.includes('affix.html')) {
        initAffixPage(session);
    } else if (path.includes('login.html')) {
        initLoginPage();
    }
});

function initLoginPage() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const email = formData.get('email');
            const password = formData.get('password');

            const { data, error } = await _supabase.auth.signInWithPassword({
                email: email,
                password: password,
            });

            if (error) {
                alert('登录失败: ' + error.message);
            } else {
                const redirectTo = sessionStorage.getItem('redirect_to') || 'index.html';
                sessionStorage.removeItem('redirect_to');
                window.location.href = redirectTo;
            }
        };
    }
}

// --- 页面初始化函数 ---

// 1. 收容物列表页 (index.html)
async function initContainmentListPage(session) {
    // 加载列表
    loadContainmentList();

    // 初始化添加收容物表单
    setupImageUpload('containment-img-btn', 'containment-paste-btn', 'containment-img-preview', 'containment-img-url');
    // 初始化编辑收容物表单
    setupImageUpload('edit-containment-img-btn', 'edit-containment-paste-btn', 'edit-containment-img-preview', 'edit-containment-img-url');

    // 添加收容物表单提交处理
    const addForm = document.getElementById('add-containment-form');
    if (addForm) {
        addForm.onsubmit = async (e) => {
            e.preventDefault();
            
            // 检查图片是否仍在上传
            if (document.getElementById('containment-img-preview').getAttribute('src') && 
                !document.getElementById('containment-img-url').value) {
                alert('图片正在上传中，请稍候...');
                return;
            }

            const formData = new FormData(e.target);
            const methods = formData.get('acquisition_methods').split(',').map(s=>s.trim()).filter(s=>s);
            const reqs = formData.get('containment_requirements').split(',').map(s=>s.trim()).filter(s=>s);

            const { error } = await _supabase.from('containments').insert({
                name: formData.get('name'),
                type: formData.get('type'),
                description: formData.get('description'),
                image_url: formData.get('image_url'),
                acquisition_methods: methods,
                containment_requirements: reqs
            });
            if (!error) { 
                alert('收容物添加成功'); 
                e.target.reset(); 
                document.getElementById('containment-img-preview').src=''; 
                closeModal('add-containment-modal');
                loadContainmentList(); // 刷新列表
            } else { 
                alert(error.message); 
            }
        };
    }

    // 编辑收容物表单提交处理
    const editForm = document.getElementById('edit-containment-form');
    if (editForm) {
        editForm.onsubmit = async (e) => {
            e.preventDefault();
            
            // 检查图片是否仍在上传
            if (document.getElementById('edit-containment-img-preview').getAttribute('src') && 
                !document.getElementById('edit-containment-img-url').value) {
                alert('图片正在上传中，请稍候...');
                return;
            }

            const formData = new FormData(e.target);
            const id = formData.get('id');
            const methods = formData.get('acquisition_methods').split(',').map(s=>s.trim()).filter(s=>s);
            const reqs = formData.get('containment_requirements').split(',').map(s=>s.trim()).filter(s=>s);

            const { error } = await _supabase.from('containments').update({
                name: formData.get('name'),
                type: formData.get('type'),
                description: formData.get('description'),
                image_url: formData.get('image_url'),
                acquisition_methods: methods,
                containment_requirements: reqs
            }).eq('id', id);
            if (!error) { 
                alert('收容物更新成功'); 
                e.target.reset(); 
                document.getElementById('edit-containment-img-preview').src=''; 
                closeModal('edit-containment-modal');
                loadContainmentList(); // 刷新列表
            } else { 
                alert(error.message); 
            }
        };
    }
}

async function loadContainmentList() {
    const { data, error } = await _supabase
        .from('containments')
        .select('*')
        .order('created_at', { ascending: false });

    const container = document.getElementById('containment-list');

    if (error || !data) {
        container.innerHTML = `<p style="text-align:center; width:100%">无法加载数据，请确认您已<a href="#" onclick="document.getElementById('auth-link').click()">登录</a>。</p>`;
        return;
    }

    const cardsHtml = await Promise.all(data.map(async (item) => {
        const signedUrl = await getSignedUrl(item.image_url);
        
        return `
            <div class="card" onclick="window.location.href='detail.html?id=${item.id}'">
                <div class="card-img-wrapper">
                    <div style="position:absolute; top:10px; left:10px; z-index:1; display:flex; align-items:center; gap:5px">
                        <span class="type-badge type-${item.type}" style="position:static">${item.type}</span>
                        <span style="color:white; font-weight:bold; text-shadow: 0 1px 3px rgba(0,0,0,0.8); font-size:1rem">${item.name}</span>
                    </div>
                    <!-- 编辑、删除按钮 -->
                    <div class="card-actions">
                        <button class="card-btn edit-btn" onclick="event.stopPropagation(); editContainment(${item.id})">
                            ✏️
                        </button>
                        <button class="card-btn delete-btn" onclick="event.stopPropagation(); deleteContainment(${item.id})">
                            🗑️
                        </button>
                    </div>
                    <img src="${signedUrl}" class="card-img" alt="${item.name}">
                </div>
            </div>
        `;
    }));

    container.innerHTML = cardsHtml.join('');
}

// 编辑收容物
async function editContainment(id) {
    // 获取收容物数据
    const { data: containment, error } = await _supabase
        .from('containments')
        .select('*')
        .eq('id', id)
        .single();
    
    if (error) {
        alert('获取收容物数据失败: ' + error.message);
        return;
    }
    
    // 填充编辑表单
    document.getElementById('edit-id').value = containment.id;
    document.querySelector('#edit-containment-form input[name="name"]').value = containment.name;
    document.querySelector('#edit-containment-form select[name="type"]').value = containment.type;
    document.querySelector('#edit-containment-form textarea[name="description"]').value = containment.description;
    document.querySelector('#edit-containment-form input[name="acquisition_methods"]').value = containment.acquisition_methods.join(', ');
    document.querySelector('#edit-containment-form input[name="containment_requirements"]').value = containment.containment_requirements.join(', ');
    
    // 填充图片
    const signedUrl = await getSignedUrl(containment.image_url);
    document.getElementById('edit-containment-img-url').value = containment.image_url;
    document.getElementById('edit-containment-img-preview').src = signedUrl;
    
    // 打开编辑模态框
    openModal('edit-containment-modal');
}

// 删除收容物
async function deleteContainment(id) {
    if (confirm('确定要删除这个收容物吗？')) {
        const { error } = await _supabase
            .from('containments')
            .delete()
            .eq('id', id);
        
        if (error) {
            alert('删除失败: ' + error.message);
        } else {
            alert('收容物删除成功');
            loadContainmentList(); // 刷新列表
        }
    }
}

// 2. 词条页 (affix.html)
async function initAffixPage(session) {
    loadAffixList();

    // 添加词条表单提交处理
    const addForm = document.getElementById('add-affix-form');
    if (addForm) {
        addForm.onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const { error } = await _supabase.from('affixes').insert({
                name: formData.get('name'),
                type: formData.get('type'),
                quality: formData.get('quality'),
                description: formData.get('description')
            });
            if (!error) { 
                alert('词条添加成功'); 
                e.target.reset(); 
                closeModal('add-affix-modal');
                loadAffixList(); // 刷新列表
            } else { 
                alert(error.message); 
            }
        };
    }

    // 编辑词条表单提交处理
    const editForm = document.getElementById('edit-affix-form');
    if (editForm) {
        editForm.onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const id = formData.get('id');
            
            const { error } = await _supabase.from('affixes').update({
                name: formData.get('name'),
                type: formData.get('type'),
                quality: formData.get('quality'),
                description: formData.get('description')
            }).eq('id', id);
            
            if (!error) { 
                alert('词条更新成功'); 
                e.target.reset(); 
                closeModal('edit-affix-modal');
                loadAffixList(); // 刷新列表
            } else { 
                alert(error.message); 
            }
        };
    }
}

async function loadAffixList() {
    const { data, error } = await _supabase
        .from('affixes')
        .select('*')
        .order('created_at', { ascending: false });

    const container = document.getElementById('affix-list');
    if (error || !data) {
        container.innerHTML = `<p>无法加载数据</p>`;
        return;
    }

    container.innerHTML = data.map(item => {
        // 根据品质设置背景色
        let bgColor = '#f9fafb'; // 默认白色品质
        if (item.quality === '蓝色') bgColor = '#eff6ff';
        if (item.quality === '金色') bgColor = '#fffbeb';
        
        return `
            <div class="card" style="cursor:default; position:relative; background-color:${bgColor};">
                <div class="card-body">
                    <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.5rem">
                        <span class="type-badge type-${item.type}">${item.type}</span>
                        <h3 class="card-title" style="font-size:1.1rem; margin:0">${item.name}</h3>
                    </div>
                    <p class="card-desc" style="-webkit-line-clamp:5">${item.description}</p>
                </div>
                <!-- 编辑、删除按钮 -->
                <div class="card-actions">
                    <button class="card-btn edit-btn" onclick="event.stopPropagation(); editAffix(${item.id})">
                        ✏️
                    </button>
                    <button class="card-btn delete-btn" onclick="event.stopPropagation(); deleteAffix(${item.id})">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// 3. 详情页 (detail.html)
// 切换编辑皮肤模态框的词条模式
function toggleEditAffixMode() {
    const mode = document.querySelector('input[name="edit_affix_mode"]:checked').value;
    document.getElementById('edit-affix-mode-select').style.display = mode === 'select' ? 'block' : 'none';
    document.getElementById('edit-affix-mode-create').style.display = mode === 'create' ? 'block' : 'none';
}

async function initContainmentDetailPage(session) {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) return;

    // 填充隐藏域
    const hiddenInput = document.getElementById('skin-containment-id');
    if (hiddenInput) hiddenInput.value = id;

    // 加载详情
    loadContainmentDetailData(id);

    // 初始化添加皮肤表单
    setupImageUpload('skin-img-btn', 'skin-paste-btn', 'skin-img-preview', 'skin-img-url');
    // 初始化编辑皮肤表单
    setupImageUpload('edit-skin-img-btn', 'edit-skin-paste-btn', 'edit-skin-img-preview', 'edit-skin-img-url');
    
    // 加载词条选项
    loadAffixOptions();
    // 初始化编辑皮肤的词条选项（复用现有选项）
    const editSelect = document.getElementById('edit-skin-affix-select');
    const addSelect = document.getElementById('skin-affix-select');
    if (editSelect && addSelect) {
        editSelect.innerHTML = addSelect.innerHTML;
    }

    // 添加皮肤表单提交处理
    const addForm = document.getElementById('add-skin-form');
    if (addForm) {
        addForm.onsubmit = async (e) => {
            e.preventDefault();
            
            // 检查图片是否仍在上传
            if (document.getElementById('skin-img-preview').getAttribute('src') && 
                !document.getElementById('skin-img-url').value) {
                alert('图片正在上传中，请稍候...');
                return;
            }

            const formData = new FormData(e.target);
            const type = formData.get('type');
            let finalAffixId = null;

            // 如果是异色皮肤，处理词条逻辑
            if (type === 'variant') {
                const affixMode = formData.get('affix_mode');
                
                if (affixMode === 'select') {
                    finalAffixId = formData.get('affix_id');
                    if (!finalAffixId) {
                        alert('请选择一个词条');
                        return;
                    }
                } else if (affixMode === 'create') {
                    // 创建新词条
                    const newAffixName = formData.get('new_affix_name');
                    if (!newAffixName) {
                        alert('请输入新词条名称');
                        return;
                    }

                    const { data: newAffix, error: affixError } = await _supabase.from('affixes').insert({
                        name: newAffixName,
                        type: formData.get('new_affix_type'),
                        quality: formData.get('new_affix_quality'),
                        description: formData.get('new_affix_desc')
                    }).select().single();

                    if (affixError) {
                        alert('创建新词条失败: ' + affixError.message);
                        return;
                    }
                    finalAffixId = newAffix.id;
                    // 刷新词条选项列表
                    await loadAffixOptions();
                }
            }
            
            const { error } = await _supabase.from('skins').insert({
                containment_id: id,
                name: formData.get('name'),
                image_url: formData.get('image_url'),
                is_original: type === 'original',
                affix_id: finalAffixId
            });
            if (!error) { 
                alert('皮肤添加成功'); 
                e.target.reset(); 
                document.getElementById('skin-img-preview').src=''; 
                // 重置隐藏域
                document.getElementById('skin-containment-id').value = id;
                // 重置UI状态
                document.getElementById('affix-mode-select').style.display = 'block';
                document.getElementById('affix-mode-create').style.display = 'none';
                
                closeModal('add-skin-modal');
                // 只刷新皮肤列表，不刷新其他内容
                loadSkinList(id);
            } else { 
                alert(error.message); 
            }
        };
    }

    // 编辑皮肤表单提交处理
    const editForm = document.getElementById('edit-skin-form');
    if (editForm) {
        editForm.onsubmit = async (e) => {
            e.preventDefault();
            
            // 检查图片是否仍在上传
            if (document.getElementById('edit-skin-img-preview').getAttribute('src') && 
                !document.getElementById('edit-skin-img-url').value) {
                alert('图片正在上传中，请稍候...');
                return;
            }

            const formData = new FormData(e.target);
            const skinId = formData.get('id');
            let finalAffixId = null;

            // 处理词条逻辑
            const affixMode = formData.get('edit_affix_mode');
            if (affixMode === 'select') {
                    finalAffixId = formData.get('affix_id');
                } else if (affixMode === 'create') {
                    // 创建新词条
                    const newAffixName = formData.get('new_affix_name');
                    if (!newAffixName) {
                        alert('请输入新词条名称');
                        return;
                    }

                    const { data: newAffix, error: affixError } = await _supabase.from('affixes').insert({
                        name: newAffixName,
                        type: formData.get('new_affix_type'),
                        quality: formData.get('new_affix_quality'),
                        description: formData.get('new_affix_desc')
                    }).select().single();

                    if (affixError) {
                        alert('创建新词条失败: ' + affixError.message);
                        return;
                    }
                    finalAffixId = newAffix.id;
                    // 刷新词条选项列表
                    await loadAffixOptions();
                }
            
            const { error } = await _supabase.from('skins').update({
                name: formData.get('name'),
                image_url: formData.get('image_url'),
                affix_id: finalAffixId
            }).eq('id', skinId);
            
            if (!error) { 
                alert('皮肤更新成功'); 
                e.target.reset(); 
                document.getElementById('edit-skin-img-preview').src=''; 
                // 重置UI状态
                document.getElementById('edit-affix-mode-select').style.display = 'block';
                document.getElementById('edit-affix-mode-create').style.display = 'none';
                
                closeModal('edit-skin-modal');
                // 只刷新皮肤列表，不刷新其他内容
                loadSkinList(id);
            } else { 
                alert(error.message); 
            }
        };
    }
}

// 只刷新皮肤列表，不刷新其他内容
async function loadSkinList(id) {
    // 获取收容物基础信息（用于创建虚拟原始皮肤）
    const { data: item } = await _supabase
        .from('containments')
        .select('name, image_url, type')
        .eq('id', id)
        .single();
    
    if (!item) {
        return;
    }

    // 获取皮肤与词条
    const { data: skins } = await _supabase
        .from('skins')
        .select(`*, affixes ( name, type, description, quality )`)
        .eq('containment_id', id);

    // 处理皮肤数据，确保包含原始皮肤
    let finalSkins = skins || [];
    
    // 检查是否已有原始皮肤记录
    const hasOriginalSkin = finalSkins.some(skin => skin.is_original);
    
    // 如果没有原始皮肤，创建一个虚拟的原始皮肤记录
    if (!hasOriginalSkin) {
        const originalSkin = {
            id: 0, // 虚拟ID
            containment_id: id,
            name: item.name,
            image_url: item.image_url,
            is_original: true,
            affix_id: null,
            affixes: null, // 没有关联词条
            created_at: new Date()
        };
        
        // 将虚拟原始皮肤添加到列表开头
        finalSkins = [originalSkin, ...finalSkins];
    }

    const skinContainer = document.getElementById('skin-list');
    if (finalSkins.length > 0) {
        const skinsHtml = await Promise.all(finalSkins.map(async (skin) => {
            const skinUrl = await getSignedUrl(skin.image_url);
            const affix = skin.affixes;
            
            let affixHtml = '';
            if (affix) {
                affixHtml = `
                    <div class="affix-info">
                        <p style="margin:5px 0">
                            <span class="affix-badge quality-${affix.quality}">[${affix.type}]</span> ${affix.name}
                        </p>
                        <p style="font-size:0.85rem; color:#666;">${affix.description}</p>
                    </div>
                `;
            } else {
                affixHtml = `<div class="affix-info" style="color:#999; font-size:0.85rem">原始皮肤无固定词条</div>`;
            }

            return `
                <div class="card skin-card" style="cursor:default">
                    <div class="card-img-wrapper">
                        <img src="${skinUrl}" class="card-img">
                        <div style="position:absolute; top:10px; left:10px; z-index:1; display:flex; align-items:center; gap:5px">
                            ${skin.is_original ? '<span class="type-badge" style="background:#444; position:static">原始</span>' : '<span class="type-badge" style="background:#8b5cf6; position:static">异色</span>'}
                            <span style="color:white; font-weight:bold; text-shadow: 0 1px 3px rgba(0,0,0,0.8); font-size:0.9rem">${skin.name}</span>
                        </div>
                        <!-- 编辑、删除按钮 -->
                        ${skin.id !== 0 ? `
                        <div class="card-actions">
                            <button class="card-btn edit-btn" onclick="event.stopPropagation(); editSkin(${skin.id})">
                                ✏️
                            </button>
                            <button class="card-btn delete-btn" onclick="event.stopPropagation(); deleteSkin(${skin.id})">
                                🗑️
                            </button>
                        </div>
                        ` : ''}
                    </div>
                    <div class="card-body">
                        ${affixHtml}
                    </div>
                </div>
            `;
        }));
        
        skinContainer.innerHTML = skinsHtml.join('');
    } else {
        skinContainer.innerHTML = '<p>暂无皮肤档案</p>';
    }
}

async function loadContainmentDetailData(id) {
    // 1. 获取收容物基础信息
    const { data: item, error } = await _supabase
        .from('containments')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        alert('加载失败，请确认已登录');
        return;
    }

    document.getElementById('detail-name').textContent = item.name;
    document.getElementById('detail-type').className = `type-badge type-${item.type}`;
    document.getElementById('detail-type').textContent = item.type;
    document.getElementById('detail-desc').textContent = item.description;

    const methodsHtml = (item.acquisition_methods || []).map(m => `<span class="pill method">获取: ${m}</span>`).join('');
    const reqsHtml = (item.containment_requirements || []).map(r => `<span class="pill req">要求: ${r}</span>`).join('');
    document.getElementById('detail-tags').innerHTML = methodsHtml + reqsHtml;
    
    // 2. 加载皮肤列表
    loadSkinList(id);
}

// 删除皮肤
async function deleteSkin(id) {
    if (confirm('确定要删除这个皮肤吗？')) {
        const { error } = await _supabase
            .from('skins')
            .delete()
            .eq('id', id);
        
        if (error) {
            alert('删除失败: ' + error.message);
        } else {
            alert('皮肤删除成功');
            // 只刷新皮肤列表，不刷新其他内容
            const params = new URLSearchParams(window.location.search);
            const containmentId = params.get('id');
            if (containmentId) {
                loadSkinList(containmentId);
            }
        }
    }
}

// 编辑皮肤
async function editSkin(id) {
    // 获取皮肤数据
    const { data: skin, error } = await _supabase
        .from('skins')
        .select('*')
        .eq('id', id)
        .single();
    
    if (error) {
        alert('获取皮肤数据失败: ' + error.message);
        return;
    }
    
    // 填充编辑表单
    document.getElementById('edit-skin-id').value = skin.id;
    document.getElementById('edit-skin-containment-id').value = skin.containment_id;
    document.querySelector('#edit-skin-form input[name="name"]').value = skin.name;
    
    // 填充图片
    const signedUrl = await getSignedUrl(skin.image_url);
    document.getElementById('edit-skin-img-url').value = skin.image_url;
    document.getElementById('edit-skin-img-preview').src = signedUrl;
    
    // 填充词条选项
    const editSelect = document.getElementById('edit-skin-affix-select');
    if (editSelect) {
        editSelect.value = skin.affix_id || '';
    }
    
    // 初始化词条模式
    document.getElementById('edit-affix-mode-select').style.display = 'block';
    document.getElementById('edit-affix-mode-create').style.display = 'none';
    document.querySelector('input[name="edit_affix_mode"][value="select"]').checked = true;
    
    // 打开编辑模态框
    openModal('edit-skin-modal');
}

// 删除词条
async function deleteAffix(id) {
    if (confirm('确定要删除这个词条吗？')) {
        const { error } = await _supabase
            .from('affixes')
            .delete()
            .eq('id', id);
        
        if (error) {
            alert('删除失败: ' + error.message);
        } else {
            alert('词条删除成功');
            // 刷新词条列表
            loadAffixList();
        }
    }
}

// 编辑词条
async function editAffix(id) {
    // 获取词条数据
    const { data: affix, error } = await _supabase
        .from('affixes')
        .select('*')
        .eq('id', id)
        .single();
    
    if (error) {
        alert('获取词条数据失败: ' + error.message);
        return;
    }
    
    // 填充编辑表单
    document.getElementById('edit-affix-id').value = affix.id;
    document.querySelector('#edit-affix-form input[name="name"]').value = affix.name;
    document.querySelector('#edit-affix-form select[name="type"]').value = affix.type;
    
    // 选择对应的品质单选按钮
    const qualityRadios = document.querySelectorAll('#edit-affix-form input[name="quality"]');
    qualityRadios.forEach(radio => {
        radio.checked = radio.value === affix.quality;
    });
    
    document.querySelector('#edit-affix-form textarea[name="description"]').value = affix.description;
    
    // 打开编辑模态框
    openModal('edit-affix-modal');
}

async function loadAffixOptions() {
    const { data } = await _supabase.from('affixes').select('id, name, type, quality');
    
    // 生成词条选项HTML
    const optionsHtml = '<option value="">选择已有词条...</option>' + 
        (data ? data.map(i => `<option value="${i.id}">[${i.type}-${i.quality}] ${i.name}</option>`).join('') : '');
    
    // 更新添加皮肤的词条选项
    const addSelect = document.getElementById('skin-affix-select');
    if(addSelect) addSelect.innerHTML = optionsHtml;
    
    // 更新编辑皮肤的词条选项
    const editSelect = document.getElementById('edit-skin-affix-select');
    if(editSelect) editSelect.innerHTML = optionsHtml;
}
