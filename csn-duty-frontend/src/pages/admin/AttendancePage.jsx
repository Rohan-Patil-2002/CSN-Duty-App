import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Percent,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import masterDataService from '../../services/masterDataService';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { RANKS } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/errorHandler';
import {
  Alert,
  Button,
  EmptyState,
  Loader,
  Select,
} from '../../components/common';
import OfficerAttendanceModal from './OfficerAttendanceModal';
import './AttendancePage.css';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export default function AttendancePage() {
  const toast = useToast();
  const now = useMemo(() => new Date(), []);
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // Month & Year state
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);

  // Filters & Search
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [departmentId, setDepartmentId] = useState('');
  const [unit, setUnit] = useState('');
  const [rank, setRank] = useState('');

  // Dropdown options
  const [departments, setDepartments] = useState([]);
  const [units, setUnits] = useState([]);
  const [ranks, setRanks] = useState(RANKS);

  // Summary cards state
  const [summary, setSummary] = useState({
    totalOfficers: 0,
    presentToday: 0,
    absentToday: 0,
    attendancePercentage: 0,
    todayDate: '',
  });
  const [loadingSummary, setLoadingSummary] = useState(true);

  // Table & pagination state
  const [rows, setRows] = useState([]);
  const [loadingTable, setLoadingTable] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('fullName');
  const [sortDirection, setSortDirection] = useState('asc');

  // CSV export state
  const [exporting, setExporting] = useState(false);

  // Individual Officer Calendar Modal
  const [selectedOfficer, setSelectedOfficer] = useState(null);

  const yearOptions = useMemo(() => {
    const list = [];
    for (let y = currentYear - 5; y <= currentYear + 2; y++) {
      list.push({ value: y, label: String(y) });
    }
    return list;
  }, [currentYear]);

  // Load filter dropdown metadata once
  useEffect(() => {
    let active = true;
    async function loadFilterOptions() {
      try {
        const [deptRes, filterRes] = await Promise.all([
          masterDataService.getAllDepartments(),
          attendanceService.getFilterOptions(),
        ]);
        if (!active) return;
        setDepartments(Array.isArray(deptRes) ? deptRes : []);
        setUnits(Array.isArray(filterRes?.units) ? filterRes.units : []);

        const dbRanks = Array.isArray(filterRes?.ranks) ? filterRes.ranks : [];
        const mergedRanks = Array.from(new Set([...RANKS, ...dbRanks])).filter(Boolean);
        setRanks(mergedRanks);
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Failed to load attendance filter options.'));
        }
      }
    }
    loadFilterOptions();
    return () => {
      active = false;
    };
  }, [toast]);

  // Load summary cards
  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await attendanceService.getSummary({
        month,
        year,
        departmentId,
        unit,
        rank,
        search: debouncedSearch.trim(),
      });
      setSummary({
        totalOfficers: data?.totalOfficers ?? 0,
        presentToday: data?.presentToday ?? 0,
        absentToday: data?.absentToday ?? 0,
        attendancePercentage: data?.attendancePercentage ?? 0,
        todayDate: data?.todayDate ?? '',
      });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load attendance summary.'));
    } finally {
      setLoadingSummary(false);
    }
  }, [month, year, departmentId, unit, rank, debouncedSearch, toast]);

  // Load monthly attendance table
  const fetchMonthlyTable = useCallback(async () => {
    setLoadingTable(true);
    setError('');
    try {
      const data = await attendanceService.getMonthlyAttendance({
        month,
        year,
        departmentId,
        unit,
        rank,
        search: debouncedSearch.trim(),
        page,
        size,
        sortBy,
        sortDirection,
      });
      setRows(Array.isArray(data?.content) ? data.content : []);
      setTotalElements(data?.totalElements ?? 0);
      setTotalPages(Math.max(1, data?.totalPages ?? 1));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load monthly attendance records.'));
    } finally {
      setLoadingTable(false);
    }
  }, [month, year, departmentId, unit, rank, debouncedSearch, page, size, sortBy, sortDirection]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchMonthlyTable();
  }, [fetchMonthlyTable]);

  // Month navigation handlers
  const handleMonthYearChange = (newMonth, newYear) => {
    setMonth(newMonth);
    setYear(newYear);
    setPage(0);
  };

  const handlePrevMonth = () => {
    if (month === 1) {
      handleMonthYearChange(12, year - 1);
    } else {
      handleMonthYearChange(month - 1, year);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      handleMonthYearChange(1, year + 1);
    } else {
      handleMonthYearChange(month + 1, year);
    }
  };

  const handleCurrentMonth = () => {
    handleMonthYearChange(currentMonth, currentYear);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDepartmentId('');
    setUnit('');
    setRank('');
    setMonth(currentMonth);
    setYear(currentYear);
    setPage(0);
  };

  const handleSort = (field) => {
    setPage(0);
    if (sortBy === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const handleDownloadCsv = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await attendanceService.exportMonthlyCsv({
        month,
        year,
        departmentId,
        unit,
        rank,
        search: debouncedSearch.trim(),
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to export monthly attendance CSV.'));
    } finally {
      setExporting(false);
    }
  };

  const selectedMonthName = MONTHS.find((m) => m.value === month)?.label || '';
  const startItem = totalElements === 0 ? 0 : page * size + 1;
  const endItem = Math.min((page + 1) * size, totalElements);

  const renderSortIcon = (field) => {
    if (sortBy !== field) return <ArrowUpDown size={13} style={{ opacity: 0.45 }} />;
    return (
      <ArrowUpDown
        size={13}
        style={{
          color: 'var(--navy-700)',
          transform: sortDirection === 'desc' ? 'rotate(180deg)' : 'none',
        }}
      />
    );
  };

  const getPercentageBadgeClass = (pct) => {
    if (pct >= 85) return 'high';
    if (pct >= 60) return 'medium';
    return 'low';
  };

  return (
    <div className="attendance-page">
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Attendance Management</h1>
          <p className="page-subtitle">
            Monitor daily officer check-ins, monthly attendance records, and export attendance sheets.
          </p>
        </div>

        <div className="att-header-actions">
          <Button
            variant="primary"
            onClick={handleDownloadCsv}
            loading={exporting}
            disabled={loadingTable}
          >
            <Download size={16} />
            Download CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="att-stats-grid">
        <div className="att-stat-card total">
          <div>
            <div className="att-stat-label">Total Officers</div>
            <div className="att-stat-value">
              {loadingSummary ? '—' : summary.totalOfficers}
            </div>
            <div className="att-stat-hint">Active roster matching filters</div>
          </div>
          <div className="att-stat-icon total">
            <Users size={20} />
          </div>
        </div>

        <div className="att-stat-card present">
          <div>
            <div className="att-stat-label">Present Today</div>
            <div className="att-stat-value">
              {loadingSummary ? '—' : summary.presentToday}
            </div>
            <div className="att-stat-hint">
              {summary.todayDate ? `Date: ${summary.todayDate}` : 'Checked in today'}
            </div>
          </div>
          <div className="att-stat-icon present">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="att-stat-card absent">
          <div>
            <div className="att-stat-label">Absent Today</div>
            <div className="att-stat-value">
              {loadingSummary ? '—' : summary.absentToday}
            </div>
            <div className="att-stat-hint">Confirmed absences today</div>
          </div>
          <div className="att-stat-icon absent">
            <UserX size={20} />
          </div>
        </div>

        <div className="att-stat-card pct">
          <div>
            <div className="att-stat-label">Attendance Percentage</div>
            <div className="att-stat-value">
              {loadingSummary ? '—' : `${Number(summary.attendancePercentage || 0).toFixed(2)}%`}
            </div>
            <div className="att-stat-hint">
              {selectedMonthName} {year}
            </div>
          </div>
          <div className="att-stat-icon pct">
            <Percent size={20} />
          </div>
        </div>
      </div>

      {/* Month Navigation & Filters Toolbar */}
      <div className="att-toolbar">
        <div className="att-nav-row">
          <div className="att-month-nav">
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrevMonth}
              aria-label="Previous Month"
            >
              <ChevronLeft size={16} />
              Previous Month
            </Button>

            <div className="att-month-year-selectors">
              <div className="att-inline-select">
                <Calendar size={15} className="att-inline-icon" />
                <select
                  className="form-control"
                  value={month}
                  onChange={(e) => handleMonthYearChange(Number(e.target.value), year)}
                  aria-label="Select Month"
                >
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <select
                className="form-control att-year-select"
                value={year}
                onChange={(e) => handleMonthYearChange(month, Number(e.target.value))}
                aria-label="Select Year"
              >
                {yearOptions.map((y) => (
                  <option key={y.value} value={y.value}>
                    {y.label}
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleNextMonth}
              aria-label="Next Month"
            >
              Next Month
              <ChevronRight size={16} />
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleCurrentMonth}
              disabled={month === currentMonth && year === currentYear}
            >
              Current Month
            </Button>
          </div>
        </div>

        <div className="att-filter-row">
          <div className="ui-search-input-wrap att-search-wrap">
            <Search size={16} className="ui-search-icon" />
            <input
              type="text"
              className="form-control ui-search-input"
              placeholder="Search officer by name or batch number..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              aria-label="Search Officer by name or batch number"
            />
          </div>

          <Select
            name="departmentId"
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setPage(0);
            }}
            placeholder="All Departments"
            options={departments.map((d) => ({ value: String(d.deptId), label: d.deptName }))}
            aria-label="Select Department"
          />

          <Select
            name="unit"
            value={unit}
            onChange={(e) => {
              setUnit(e.target.value);
              setPage(0);
            }}
            placeholder="All Units"
            options={units}
            aria-label="Select Unit"
          />

          <Select
            name="rank"
            value={rank}
            onChange={(e) => {
              setRank(e.target.value);
              setPage(0);
            }}
            placeholder="All Ranks"
            options={ranks}
            aria-label="Select Rank"
          />

          <Button
            variant="secondary"
            size="sm"
            onClick={handleResetFilters}
            title="Reset all filters"
          >
            <RotateCcw size={14} />
            Reset
          </Button>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onClose={() => setError('')} />}

      {/* All Officers Attendance Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {loadingTable ? (
          <Loader fullPage text={`Loading ${selectedMonthName} ${year} attendance...`} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No attendance records found"
            description="No officers match the selected month, year, or filter criteria."
            action={
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('badgeNo')}>
                        Batch Number {renderSortIcon('badgeNo')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('fullName')}>
                        Officer Full Name {renderSortIcon('fullName')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('rankName')}>
                        Rank {renderSortIcon('rankName')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('departmentName')}>
                        Department {renderSortIcon('departmentName')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('unit')}>
                        Unit {renderSortIcon('unit')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('presentDays')}>
                        Present Days {renderSortIcon('presentDays')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('absentDays')}>
                        Absent Days {renderSortIcon('absentDays')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('totalWorkingDays')}>
                        Total Working Days {renderSortIcon('totalWorkingDays')}
                      </button>
                    </th>
                    <th>
                      <button type="button" className="att-sort-btn" onClick={() => handleSort('attendancePercentage')}>
                        Attendance % {renderSortIcon('attendancePercentage')}
                      </button>
                    </th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.userId}>
                      <td>
                        <span className="att-badge-no">{row.badgeNo || '—'}</span>
                      </td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {row.fullName || '—'}
                      </td>
                      <td>{row.rankName || '—'}</td>
                      <td>{row.departmentName || '—'}</td>
                      <td>{row.unit || '—'}</td>
                      <td>
                        <span className="att-count-pill present">{row.presentDays}</span>
                      </td>
                      <td>
                        <span className="att-count-pill absent">{row.absentDays}</span>
                      </td>
                      <td>
                        <span className="att-count-pill neutral">{row.totalWorkingDays}</span>
                      </td>
                      <td>
                        <span className={`att-pct-pill ${getPercentageBadgeClass(row.attendancePercentage)}`}>
                          {Number(row.attendancePercentage || 0).toFixed(2)}%
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedOfficer(row)}
                        >
                          <Eye size={14} />
                          View Attendance
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ui-pagination">
              <div>
                Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{' '}
                <strong>{totalElements}</strong> officers
              </div>

              <div className="ui-pagination-controls">
                <select
                  className="form-control"
                  style={{ width: 'auto', padding: '5px 8px', fontSize: '12.5px' }}
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPage(0);
                  }}
                  aria-label="Rows per page"
                >
                  {[10, 25, 50].map((s) => (
                    <option key={s} value={s}>
                      {s} / page
                    </option>
                  ))}
                </select>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </Button>
                <span style={{ fontSize: '12.5px', padding: '0 4px' }}>
                  Page {page + 1} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Individual Officer Monthly Attendance Calendar Modal */}
      <OfficerAttendanceModal
        isOpen={Boolean(selectedOfficer)}
        onClose={() => setSelectedOfficer(null)}
        officer={selectedOfficer}
        month={month}
        year={year}
        onMonthYearChange={handleMonthYearChange}
      />
    </div>
  );
}
