import { useState, useEffect, useRef } from 'react'
import { useTransactions } from '../context/TransactionContext'
import { useCategories } from '../context/CategoriesContext'
import { formatNumber } from '../utils/format'
import toast from 'react-hot-toast'

export default function ExportModal({ onClose }) {
  const { transactions } = useTransactions()
  const { categories } = useCategories()
  const [period, setPeriod] = useState('3')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [exportType, setExportType] = useState('csv')
  const [isGenerating, setIsGenerating] = useState(false)
  const modalRef = useRef(null)

  useEffect(() => {
    const now = new Date()
    const end = now.toISOString().slice(0, 10)
    setEndDate(end)
    const start = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())
    setStartDate(start.toISOString().slice(0, 10))
  }, [])

  useEffect(() => {
    if (period === 'custom') return
    const now = new Date()
    const end = now.toISOString().slice(0, 10)
    setEndDate(end)
    const months = parseInt(period)
    const start = new Date(now.getFullYear(), now.getMonth() - months, now.getDate())
    setStartDate(start.toISOString().slice(0, 10))
  }, [period])

  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) onClose()
  }

  const getFilteredTransactions = () => {
    if (!startDate || !endDate) return []
    return transactions.filter(t => t.date >= startDate && t.date <= endDate)
  }

  const formatDateExport = (dateStr) => {
    const [y, m, d] = dateStr.split('-')
    return `${d}/${m}/${y}`
  }

  const exportCSV = () => {
    const filtered = getFilteredTransactions()
    if (filtered.length === 0) {
      toast.error('📭 Nessuna transazione nel periodo selezionato.')
      return
    }

    const headers = ['Data', 'Tipo', 'Categoria', 'Importo', 'Nota']
    const rows = filtered.map(t => {
      const catList = categories[t.type] || []
      const cat = catList.find(c => c.name === t.category)
      return [
        formatDateExport(t.date),
        t.type === 'expense' ? 'Spesa' : 'Entrata',
        t.category,
        formatNumber(t.amount),
        t.note || ''
      ]
    })

    let csv = headers.join(',') + '\n'
    rows.forEach(row => {
      csv += row.map(cell => `"${cell}"`).join(',') + '\n'
    })

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `transazioni_${startDate}_${endDate}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('📄 CSV esportato con successo!')
  }

  const exportPDF = async () => {
    const filtered = getFilteredTransactions()
    if (filtered.length === 0) {
      toast.error('📭 Nessuna transazione nel periodo selezionato.')
      return
    }

    setIsGenerating(true)
    const loadingToast = toast.loading('⏳ Generazione PDF in corso...')

    try {
      const [jsPDF, autoTable] = await Promise.all([
        import('jspdf').then(m => m.default),
        import('jspdf-autotable').then(m => m.default)
      ])

      const doc = new jsPDF('p', 'mm', 'a4')
      const pageWidth = doc.internal.pageSize.getWidth()
      const margin = 15
      let yPos = 30

      const logoSize = 16
      const logoX = (pageWidth - logoSize) / 2
      const logoY = yPos
      doc.setFillColor(212, 148, 43)
      doc.roundedRect(logoX, logoY, logoSize, logoSize, 3, 3, 'F')
      doc.setFontSize(22)
      doc.setTextColor(10, 12, 16)
      doc.setFont('helvetica', 'bold')
      doc.text('F', pageWidth / 2, logoY + logoSize / 2 + 2.5, { align: 'center' })
      yPos += logoSize + 12

      doc.setFontSize(24)
      doc.setTextColor(10, 12, 16)
      doc.setFont('helvetica', 'bold')
      doc.text('Fin.Io', pageWidth / 2, yPos, { align: 'center' })
      yPos += 10

      doc.setFontSize(11)
      doc.setTextColor(100, 100, 100)
      doc.setFont('helvetica', 'normal')
      doc.text(
        `Report Transazioni · ${formatDateExport(startDate)} - ${formatDateExport(endDate)}`,
        pageWidth / 2,
        yPos,
        { align: 'center' }
      )
      yPos += 12

      doc.setDrawColor(220, 220, 220)
      doc.line(margin, yPos, pageWidth - margin, yPos)
      yPos += 8

      const tableData = filtered
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(t => {
          const amount = t.type === 'expense'
            ? `- € ${formatNumber(t.amount)}`
            : `+ € ${formatNumber(t.amount)}`
          return [
            formatDateExport(t.date),
            t.type === 'expense' ? 'Spesa' : 'Entrata',
            t.category,
            amount,
            t.note || ''
          ]
        })

      let totalIncome = 0
      let totalExpense = 0
      filtered.forEach(t => {
        if (t.type === 'income') totalIncome += t.amount
        else totalExpense += t.amount
      })
      const balance = totalIncome - totalExpense

      const green = [46, 158, 123]
      const greenLight = [235, 248, 242]
      const red = [196, 85, 77]
      const redLight = [248, 238, 236]

      autoTable(doc, {
        head: [['Data', 'Tipo', 'Categoria', 'Importo', 'Nota']],
        body: tableData,
        startY: yPos,
        margin: { left: margin, right: margin },
        styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 30, 40] },
        headStyles: {
          fillColor: [248, 248, 250],
          textColor: [40, 40, 50],
          fontStyle: 'bold',
          fontSize: 8,
          halign: 'center',
        },
        columnStyles: {
          0: { cellWidth: 20, halign: 'center' },
          1: { cellWidth: 25 },
          2: { cellWidth: 28 },
          3: { cellWidth: 32, halign: 'right' },
          4: { cellWidth: 'auto' }
        },
        rowStyles: (row, data) => {
          const rowData = data.table.body[row]
          if (!rowData) return {}
          const tipoCell = rowData.cells[1]
          if (!tipoCell) return {}
          const tipoText = tipoCell.text || ''
          if (tipoText.includes('Entrata')) {
            return { fillColor: greenLight, textColor: green }
          }
          if (tipoText.includes('Spesa')) {
            return { fillColor: redLight, textColor: red }
          }
          return {}
        },
        didDrawPage: (data) => {
          const pageNumber = doc.internal.getCurrentPageInfo().pageNumber
          if (pageNumber > 1) {
            doc.setFontSize(8)
            doc.setTextColor(150, 150, 150)
            doc.text(
              `Fin.Io - Report Transazioni (pagina ${pageNumber})`,
              pageWidth / 2,
              10,
              { align: 'center' }
            )
          }
        }
      })

      const finalY = doc.lastAutoTable.finalY + 8
      doc.setDrawColor(200, 200, 200)
      doc.line(margin, finalY, pageWidth - margin, finalY)
      let yTotal = finalY + 8

      const col1X = margin + 10
      const col2X = pageWidth / 2 + 10
      const colWidth = (pageWidth / 2) - margin - 20

      doc.setFontSize(11)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(30, 30, 40)
      doc.text('SPESE', col1X + colWidth / 2, yTotal, { align: 'center' })
      doc.text('ENTRATE', col2X + colWidth / 2, yTotal, { align: 'center' })

      doc.setFontSize(13)
      doc.setTextColor(red[0], red[1], red[2])
      doc.text(`- € ${formatNumber(totalExpense)}`, col1X + colWidth / 2, yTotal + 7, { align: 'center' })
      doc.setTextColor(green[0], green[1], green[2])
      doc.text(`+ € ${formatNumber(totalIncome)}`, col2X + colWidth / 2, yTotal + 7, { align: 'center' })

      const yLine = yTotal + 14
      doc.setDrawColor(200, 200, 200)
      doc.line(margin + 20, yLine, pageWidth - margin - 20, yLine)

      const ySaldo = yLine + 8
      doc.setFontSize(12)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(30, 30, 40)
      doc.text('SALDO FINALE', pageWidth / 2, ySaldo, { align: 'center' })

      const balanceColor = balance >= 0 ? green : red
      doc.setTextColor(balanceColor[0], balanceColor[1], balanceColor[2])
      doc.setFontSize(14)
      doc.text(
        `${balance >= 0 ? '+' : '-'} € ${formatNumber(Math.abs(balance))}`,
        pageWidth / 2,
        ySaldo + 7,
        { align: 'center' }
      )

      const footerY = doc.internal.pageSize.getHeight() - 10
      doc.setFontSize(7)
      doc.setTextColor(180, 180, 185)
      doc.setFont('helvetica', 'normal')
      doc.text(
        `Generato da Fin.Io il ${new Date().toLocaleDateString('it-IT')} · ${filtered.length} transazioni · ${formatDateExport(startDate)} - ${formatDateExport(endDate)}`,
        pageWidth / 2,
        footerY,
        { align: 'center' }
      )

      const fileName = `FinIo_Report_${startDate}_${endDate}.pdf`
      doc.save(fileName)
      
      toast.dismiss(loadingToast)
      toast.success('📑 PDF esportato con successo!')

    } catch (error) {
      console.error('Errore generazione PDF:', error)
      toast.dismiss(loadingToast)
      toast.error('❌ Errore durante la generazione del PDF. Riprova.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleExport = () => {
    if (exportType === 'csv') {
      exportCSV()
    } else {
      exportPDF()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
      onClick={handleOverlayClick}
    >
      <div
        ref={modalRef}
        className="w-full sm:max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto animate-zoom-in"
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span aria-hidden="true">📤</span> Esporta dati
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-white text-2xl leading-none"
            aria-label="Chiudi esportazione"
          >
            &times;
          </button>
        </div>

        <div className="mb-4">
          <p className="text-xs text-[var(--text-secondary)] mb-2">Formato</p>
          <div className="flex gap-2">
            <button
              onClick={() => setExportType('csv')}
              className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                exportType === 'csv'
                  ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                  : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--border)] hover:bg-white/10'
              }`}
              aria-label="Esporta in formato CSV"
            >
              📄 CSV
            </button>
            <button
              onClick={() => setExportType('pdf')}
              className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                exportType === 'pdf'
                  ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                  : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--border)] hover:bg-white/10'
              }`}
              aria-label="Esporta in formato PDF"
            >
              📑 PDF
            </button>
          </div>
        </div>

        <div className="mb-4">
          <p className="text-xs text-[var(--text-secondary)] mb-2">Periodo</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {['3', '6', '12'].map(months => (
              <button
                key={months}
                onClick={() => setPeriod(months)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  period === months
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                    : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--border)] hover:bg-white/10'
                }`}
                aria-label={`Ultimi ${months} mesi`}
              >
                Ultimi {months} mesi
              </button>
            ))}
            <button
              onClick={() => setPeriod('custom')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                period === 'custom'
                  ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                  : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--border)] hover:bg-white/10'
              }`}
              aria-label="Periodo personalizzato"
            >
              Personalizzato
            </button>
          </div>

          {period === 'custom' && (
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-[10px] text-[var(--text-secondary)] block mb-1" htmlFor="export-start-date">Da</label>
                <input
                  id="export-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-white/5 border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                />
              </div>
              <div className="flex-1">
                <label className="text-[10px] text-[var(--text-secondary)] block mb-1" htmlFor="export-end-date">A</label>
                <input
                  id="export-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-white/5 border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                />
              </div>
            </div>
          )}
        </div>

        <div className="bg-white/5 rounded-xl px-4 py-3 mb-4">
          <p className="text-xs text-[var(--text-secondary)] flex justify-between">
            <span>Transazioni nel periodo</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {getFilteredTransactions().length}
            </span>
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 rounded-full text-sm font-medium bg-white/5 text-[var(--text-primary)] hover:bg-white/10 transition-colors"
          >
            Annulla
          </button>
          <button
            onClick={handleExport}
            disabled={isGenerating || getFilteredTransactions().length === 0}
            className={`flex-1 px-4 py-2 rounded-full text-sm font-medium bg-[var(--accent)] text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] transition-colors active:scale-95 flex items-center justify-center gap-2 ${
              isGenerating || getFilteredTransactions().length === 0 ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            aria-label={isGenerating ? 'Generazione in corso...' : 'Esporta dati'}
          >
            {isGenerating ? (
              <>
                <svg className="animate-spin h-4 w-4 text-[var(--bg-primary)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Generando...
              </>
            ) : (
              `Esporta ${exportType === 'csv' ? 'CSV' : 'PDF'}`
            )}
          </button>
        </div>

        {getFilteredTransactions().length === 0 && (
          <p className="text-[10px] text-[var(--text-secondary)] text-center mt-2">
            ⚠️ Nessuna transazione nel periodo selezionato
          </p>
        )}
      </div>
    </div>
  )
}