const dataFile = './search-sites.txt'
let siteData = []
const searchInput = document.getElementById('searchInput')
const mainBtn = document.getElementById('mainSearch')

searchInput.addEventListener('input', () => {
    const hasQuery = searchInput.value.trim() !== ''
    mainBtn.classList.toggle('has-query', hasQuery)
    if (!hasQuery) {
        mainBtn.innerText = '貼上'
    } else {
        mainBtn.innerText = '搜尋'
    }
})

mainBtn.onclick = async () => {
    if (searchInput.value.trim() === '') {
        try {
            const text = await navigator.clipboard.readText()
            if (text) {
                searchInput.value = text
                searchInput.dispatchEvent(new Event('input'))
            }
        } catch (err) {
            alert('無法讀取剪貼簿，請檢查瀏覽器權限。')
        }
    } else {
        startSearch()
    }
}

searchInput.addEventListener('click', async () => {
    if (searchInput.value.trim() === '') {
        const text = await navigator.clipboard.readText().catch(() => '')
        if (text) {
            searchInput.value = text
            searchInput.dispatchEvent(new Event('input'))
        }
    }
})

function getIcon(url) {
    try {
        return `https://www.google.com/s2/favicons?sz=64&domain=${new URL(url).hostname}`
    } catch (e) {
        return '🔗'
    }
}

async function init() {
    try {
        const res = await fetch(dataFile)
        if (!res.ok) {
            throw new Error(`讀取資料失敗：${res.status}`)
        }
        const text = await res.text()
        const sites = text.split(/\r?\n/)
            .map((line, index) => ({ line: line.trim(), lineNumber: index + 1 }))
            .filter(({ line }) => line && !line.startsWith('#'))
            .map(({ line, lineNumber }) => {
                const columns = line.split('|').map((column) => column.trim())
                if (columns.length < 3 || columns.length > 4 || !columns[0] || !columns[1] || !columns[2]) {
                    throw new TypeError(`第 ${lineNumber} 行搜尋網站資料格式無效。`)
                }
                for (const url of [columns[1], columns[3]]) {
                    if (url && !/^https?:\/\//i.test(url)) {
                        throw new TypeError(`第 ${lineNumber} 行網址無效。`)
                    }
                }
                return {
                    name: columns[0],
                    url: columns[1],
                    tag: columns[2],
                    homeUrl: columns[3] || null
                }
            })

        let prefs = {}
        try {
            const saved = JSON.parse(localStorage.getItem('searchPrefs'))
            if (saved && typeof saved === 'object' && !Array.isArray(saved)) prefs = saved
        } catch (error) {
            console.warn('無法讀取搜尋偏好，使用預設值。', error)
        }
        const groups = Object.create(null)
        siteData = []

        sites.forEach((site, i) => {
            const normalizedSite = {
                id: i,
                name: site.name,
                url: site.url,
                tag: site.tag,
                homeUrl: site.homeUrl
            }
            siteData.push(normalizedSite)
            if (!groups[normalizedSite.tag]) groups[normalizedSite.tag] = []
            groups[normalizedSite.tag].push(normalizedSite)
        })
        render(groups, prefs)
    } catch (err) {
        console.error('無法讀取搜尋網站資料。', err)
        document.getElementById('content').innerHTML =
            '<div class="load-error">讀取失敗，請確認 search-sites.txt 存在且格式正確。</div>'
    }
}

function render(groups, prefs) {
    const container = document.getElementById('content')
    container.innerHTML = ''

    for (const [tag, sites] of Object.entries(groups)) {
        const row = document.createElement('div')
        row.className = 'tag-row'
        const header = document.createElement('button')
        header.className = 'tag-header tag-label'
        header.textContent = tag
        const grid = document.createElement('div')
        grid.className = 'site-container'
        header.onclick = () => toggleSites(grid)
        row.append(header, grid)
        container.appendChild(row)

        sites.forEach((s) => {
            const checked = prefs[s.name] !== false
            const label = document.createElement('label')
            label.className = `site-item ${checked ? 'active' : ''}`
            label.dataset.name = s.name

            // 設定滑鼠懸停提示
            if (s.homeUrl) {
                label.title = `中鍵點擊開啟首頁: ${s.homeUrl}`
            }

            const cb = document.createElement('input')
            cb.type = 'checkbox'
            cb.dataset.id = s.id
            cb.checked = checked
            const icon = document.createElement('img')
            icon.className = 'site-icon'
            icon.alt = ''
            icon.src = getIcon(s.url)
            const name = document.createElement('span')
            name.textContent = s.name
            label.append(cb, icon, name)
            cb.onchange = () => {
                label.classList.toggle('active', cb.checked)
                save()
            }

            // 中鍵點擊：開啟 D 欄網址
            label.onauxclick = (e) => {
                if (e.button === 1) { // 1 = 中鍵
                    e.preventDefault()
                    if (s.homeUrl) {
                        window.open(s.homeUrl, '_blank', 'noopener')
                    }
                }
            }

            grid.appendChild(label)
        })
    }
}

document.querySelector('.btn-toggle').onclick = () => toggleSites(document)

function toggleSites(container) {
    const items = container.querySelectorAll('.site-item')
    const anyUnchecked = Array.from(items).some((i) => !i.querySelector('input').checked)
    items.forEach((item) => {
        const cb = item.querySelector('input')
        cb.checked = anyUnchecked
        item.classList.toggle('active', anyUnchecked)
    })
    save()
}

function save() {
    const p = Object.create(null)
    document.querySelectorAll('.site-item').forEach((item) => {
        p[item.dataset.name] = item.querySelector('input').checked
    })
    try {
        localStorage.setItem('searchPrefs', JSON.stringify(p))
    } catch (error) {
        console.warn('無法儲存搜尋偏好。', error)
    }
}

function startSearch() {
    const input = document.getElementById('searchInput')
    const kw = input.value.trim()
    if (!kw) return

    const checkedBoxes = document.querySelectorAll('.site-item input:checked')
    const sel = Array.from(checkedBoxes).map((c) => siteData[c.dataset.id])

    const status = document.getElementById('searchStatus')
    if (!sel.length) {
        status.textContent = '請先選擇搜尋網站。'
        return
    }
    if (sel.length > 5 && !confirm(`即將開啟 ${sel.length} 個分頁，確定嗎？`)) return

    status.replaceChildren()
    for (let i = 0; i < sel.length; i++) {
        let finalURL = sel[i].url
        let searchWord = kw

        if (finalURL.includes('KEYWORD')) {
            searchWord = kw.toUpperCase()
            finalURL = finalURL.replace('KEYWORD', encodeURIComponent(searchWord))
        } else if (finalURL.includes('keyword')) {
            searchWord = kw.toLowerCase()
            finalURL = finalURL.replace('keyword', encodeURIComponent(searchWord))
        } else if (finalURL.includes('Keyword')) {
            searchWord = kw.charAt(0).toUpperCase() + kw.slice(1)
            finalURL = finalURL.replace('Keyword', encodeURIComponent(searchWord))
        } else {
            finalURL = finalURL.replace(/keyword/gi, encodeURIComponent(kw))
        }

        const tab = window.open('about:blank', '_blank')
        if (tab) {
            tab.opener = null
            tab.location.replace(finalURL)
        } else {
            if (!status.hasChildNodes()) status.textContent = '以下分頁未開啟，請點選連結。'
            const link = document.createElement('a')
            link.href = finalURL
            link.target = '_blank'
            link.rel = 'noopener noreferrer'
            link.textContent = sel[i].name
            status.append(link)
        }
    }
    if (status.hasChildNodes()) return
    input.value = ''
    input.dispatchEvent(new Event('input'))
}

document.getElementById('searchInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') startSearch()
})

init()
