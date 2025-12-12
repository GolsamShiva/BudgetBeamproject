const KEY = 'budgetbeam_txns_v1'
const BUDGET_KEY = 'budgetbeam_budget_v1'

const txnForm = document.getElementById('txnForm')
const typeEl = document.getElementById('type')
const categoryEl = document.getElementById('category')
const amountEl = document.getElementById('amount')
const dateEl = document.getElementById('date')
const noteEl = document.getElementById('note')
const txnList = document.getElementById('txnList')
const balanceEl = document.getElementById('balance')
const incomeEl = document.getElementById('income')
const expenseEl = document.getElementById('expense')
const pieCtx = document.getElementById('pieChart')
const filterType = document.getElementById('filterType')
const searchEl = document.getElementById('search')
const fromDate = document.getElementById('fromDate')
const toDate = document.getElementById('toDate')
const budgetForm = document.getElementById('budgetForm')
const budgetAmount = document.getElementById('budgetAmount')
const budgetAlert = document.getElementById('budgetAlert')
const monthSpentEl = document.getElementById('monthSpent')
const exportCsv = document.getElementById('exportCsv')
const resetAll = document.getElementById('resetAll')
const addSample = document.getElementById('addSample')

let editingId = null

function loadTxns() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch (e) {
    return []
  }
}

function saveTxns(arr) {
  localStorage.setItem(KEY, JSON.stringify(arr))
}

function loadBudget() {
  return Number(localStorage.getItem(BUDGET_KEY) || 0)
}

function saveBudget(n) {
  localStorage.setItem(BUDGET_KEY, String(n))
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,8)
}

function formatMoney(n) {
  return '₹' + Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

let pieChart

function render() {
  const txns = loadTxns()

  const fType = filterType.value
  const q = (searchEl.value || '').toLowerCase()
  const from = fromDate.value ? new Date(fromDate.value) : null
  const to = toDate.value ? new Date(toDate.value) : null

  const filtered = txns
    .filter(t => {
      if (fType !== 'all' && t.type !== fType) return false
      if (q && !(t.note || '').toLowerCase().includes(q) &&
               !(t.category || '').toLowerCase().includes(q))
        return false
      if (from && new Date(t.date) < from) return false
      if (to && new Date(t.date) > to) return false
      return true
    })
    .sort((a,b) => new Date(b.date) - new Date(a.date))

  txnList.innerHTML = ''
  filtered.forEach(t => {
    const div = document.createElement('div')
    div.className = 'txn'
    div.innerHTML = `
      <div class="left">
        <div class="badge ${t.type==='income'?'income':'expense'}">${t.type}</div>
        <div>
          <div style="font-weight:600">${t.category} • ${formatMoney(t.amount)}</div>
          <div class="muted" style="font-size:12px">${t.date} ${t.note? '• '+t.note : ''}</div>
        </div>
      </div>
      <div class="controls">
        <button class="small" data-id="${t.id}" data-action="edit">Edit</button>
        <button class="small" data-id="${t.id}" data-action="delete">Delete</button>
      </div>`
    txnList.appendChild(div)
  })

  const totalIncome = txns.filter(t=>t.type==='income')
    .reduce((s,t)=>s+Number(t.amount),0)

  const totalExpense = txns.filter(t=>t.type==='expense')
    .reduce((s,t)=>s+Number(t.amount),0)

  const balance = totalIncome - totalExpense

  incomeEl.textContent = formatMoney(totalIncome)
  expenseEl.textContent = formatMoney(totalExpense)
  balanceEl.textContent = formatMoney(balance)

  const expenseByCat = {}
  txns.filter(t=>t.type==='expense')
    .forEach(t=>{
      expenseByCat[t.category] = (expenseByCat[t.category] || 0) + Number(t.amount)
    })

  const labels = Object.keys(expenseByCat)
  const data = Object.values(expenseByCat)

  if (!pieChart) {
    pieChart = new Chart(pieCtx,{
      type:'pie',
      data:{ labels, datasets:[{ data }] },
      options:{ plugins:{ legend:{ position:'bottom' } } }
    })
  } else {
    pieChart.data.labels = labels
    pieChart.data.datasets[0].data = data
    pieChart.update()
  }

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const monthSpent = txns
    .filter(t=>t.type==='expense' && new Date(t.date) >= startOfMonth)
    .reduce((s,t)=>s+Number(t.amount),0)

  monthSpentEl.textContent = formatMoney(monthSpent)
  const budget = loadBudget()

  budgetAlert.style.display =
    (budget > 0 && monthSpent > budget) ? 'block' : 'none'

  txnList.querySelectorAll('button').forEach(b=>{
    b.addEventListener('click',e=>{
      const id = e.currentTarget.dataset.id
      const action = e.currentTarget.dataset.action

      if(action==='delete'){
        saveTxns(loadTxns().filter(t=>t.id!==id))
        render()
      }

      else if(action==='edit'){
        const t = loadTxns().find(x=>x.id===id)
        editingId = id
        typeEl.value = t.type
        categoryEl.value = t.category
        amountEl.value = t.amount
        dateEl.value = t.date
        noteEl.value = t.note
        document.getElementById('updateBtn').style.display = 'inline-block'
        document.getElementById('cancelEdit').style.display = 'inline-block'
        txnForm.querySelector('button[type=submit]').style.display = 'none'
      }
    })
  })
}

txnForm.addEventListener('submit',e=>{
  e.preventDefault()
  const txns = loadTxns()
  const t = {
    id: uid(),
    type: typeEl.value,
    category: categoryEl.value,
    amount: Number(amountEl.value),
    date: dateEl.value || new Date().toISOString().slice(0,10),
    note: noteEl.value
  }
  txns.push(t)
  saveTxns(txns)
  txnForm.reset()
  render()
})

document.getElementById('updateBtn').addEventListener('click',()=>{
  if (!editingId) return
  const arr = loadTxns()
  const idx = arr.findIndex(t=>t.id===editingId)
  arr[idx] = {
    id: editingId,
    type: typeEl.value,
    category: categoryEl.value,
    amount: Number(amountEl.value),
    date: dateEl.value,
    note: noteEl.value
  }
  saveTxns(arr)
  editingId = null
  txnForm.reset()
  document.getElementById('updateBtn').style.display='none'
  document.getElementById('cancelEdit').style.display='none'
  txnForm.querySelector('button[type=submit]').style.display='inline-block'
  render()
})

document.getElementById('cancelEdit').addEventListener('click',()=>{
  editingId = null
  txnForm.reset()
  document.getElementById('updateBtn').style.display='none'
  document.getElementById('cancelEdit').style.display='none'
  txnForm.querySelector('button[type=submit]').style.display='inline-block'
})

;[filterType, searchEl, fromDate, toDate].forEach(el =>
  el.addEventListener('input', render)
)

budgetForm.addEventListener('submit',e=>{
  e.preventDefault()
  saveBudget(Number(budgetAmount.value || 0))
  render()
})

budgetAmount.addEventListener('input',()=>{
  saveBudget(Number(budgetAmount.value || 0))
})

exportCsv.addEventListener('click',()=>{
  const txns = loadTxns()
  if(!txns.length) return alert('No transactions')

  const rows = [
    ['id','type','category','amount','date','note'],
    ...txns.map(t=>[
      t.id, t.type, t.category, t.amount, t.date,
      `"${(t.note || '').replace(/\"/g,'\"\"')}"`
    ])
  ]

  const csv = rows.map(r=>r.join(',')).join('\n')
  const blob = new Blob([csv],{type:'text/csv'})
  const url = URL.createObjectURL(blob)

  const a = document.createElement('a')
  a.href = url
  a.download = 'budgetbeam_transactions.csv'
  a.click()

  URL.revokeObjectURL(url)
})

resetAll.addEventListener('click',()=>{
  if(confirm('Clear all data?')){
    localStorage.removeItem(KEY)
    localStorage.removeItem(BUDGET_KEY)
    render()
  }
})

addSample.addEventListener('click',()=>{
  const sample = [
    {id:uid(),type:'income',category:'Salary',amount:50000,date:'2025-12-01',note:'Dec salary'},
    {id:uid(),type:'expense',category:'Rent',amount:12000,date:'2025-12-02',note:''},
    {id:uid(),type:'expense',category:'Food',amount:950,date:'2025-12-05',note:'Groceries'},
    {id:uid(),type:'expense',category:'Transport',amount:400,date:'2025-12-07',note:'Taxi'},
    {id:uid(),type:'income',category:'Freelance',amount:6000,date:'2025-12-09',note:'Project'}
  ]
  saveTxns(sample)
  render()
})

;(()=>{
  dateEl.value = new Date().toISOString().slice(0,10)
  budgetAmount.value = loadBudget() || ''
  render()
})()
