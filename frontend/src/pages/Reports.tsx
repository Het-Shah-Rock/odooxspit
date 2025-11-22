import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, DatePicker, Button, Table, Tag, Space } from 'antd';
import {
    BarChartOutlined,
    DollarOutlined,
    ShoppingOutlined,
    WarningOutlined,
    ShopOutlined,
    DownloadOutlined,
    RiseOutlined,
    FallOutlined,
} from '@ant-design/icons';
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import axios from 'axios';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import './Reports.css';

const { RangePicker } = DatePicker;

const COLORS = ['#714B67', '#00A09D', '#28a745', '#ffc107', '#dc3545', '#17a2b8'];

const Reports: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [inventorySummary, setInventorySummary] = useState<any>(null);
    const [salesAnalysis, setSalesAnalysis] = useState<any>(null);
    const [purchaseAnalysis, setPurchaseAnalysis] = useState<any>(null);
    const [lowStockAlerts, setLowStockAlerts] = useState<any[]>([]);
    const [supplierPerformance, setSupplierPerformance] = useState<any[]>([]);

    useEffect(() => {
        fetchAllReports();
    }, []);

    const fetchAllReports = async () => {
        setLoading(true);
        try {
            const [inventory, sales, purchase, lowStock, suppliers] = await Promise.all([
                axios.get('http://localhost:3000/api/reports/inventory-summary'),
                axios.get('http://localhost:3000/api/reports/sales-analysis'),
                axios.get('http://localhost:3000/api/reports/purchase-analysis'),
                axios.get('http://localhost:3000/api/reports/low-stock-alerts'),
                axios.get('http://localhost:3000/api/reports/supplier-performance'),
            ]);

            setInventorySummary(inventory.data);
            setSalesAnalysis(sales.data);
            setPurchaseAnalysis(purchase.data);
            setLowStockAlerts(lowStock.data);
            setSupplierPerformance(suppliers.data);
        } catch (error) {
            console.error('Error fetching reports:', error);
        } finally {
            setLoading(false);
        }
    };

    const lowStockColumns = [
        {
            title: 'Product',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Category',
            dataIndex: 'category',
            key: 'category',
            render: (text: string) => <Tag color="blue">{text}</Tag>,
        },
        {
            title: 'Current Stock',
            dataIndex: 'quantity',
            key: 'quantity',
            render: (qty: number) => (
                <span style={{ color: qty === 0 ? '#dc3545' : '#ffc107', fontWeight: 600 }}>
                    {qty}
                </span>
            ),
        },
        {
            title: 'Status',
            key: 'status',
            render: (_: any, record: any) => (
                <StatusBadge
                    status={record.quantity === 0 ? 'danger' : 'warning'}
                    text={record.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                />
            ),
        },
        {
            title: 'Supplier',
            dataIndex: 'supplier_name',
            key: 'supplier_name',
            render: (name: string) => name || <span style={{ color: '#999' }}>No Supplier</span>,
        },
    ];

    // CSV Export Functions
    const exportToCSV = (data: any[], filename: string) => {
        if (!data || data.length === 0) {
            message.warning('No data to export');
            return;
        }

        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row =>
            Object.values(row).map(val =>
                typeof val === 'string' && val.includes(',') ? `"${val}"` : val
            ).join(',')
        );

        const csv = [headers, ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        message.success('CSV exported successfully');
    };

    const handleExportCSV = () => {
        const exportData = {
            summary: inventorySummary?.summary,
            low_stock: lowStockAlerts,
            top_products: salesAnalysis?.topProducts,
            suppliers: supplierPerformance,
        };

        // Export low stock alerts
        if (lowStockAlerts && lowStockAlerts.length > 0) {
            const lowStockData = lowStockAlerts.map((item: any) => ({
                Product: item.name,
                Category: item.category,
                'Current Stock': item.quantity,
                Price: item.price,
                Supplier: item.supplier_name || 'N/A',
            }));
            exportToCSV(lowStockData, 'low_stock_alerts');
        } else {
            message.info('Exporting summary data');
            const summaryData = [{
                'Total Products': inventorySummary?.summary?.total_products || 0,
                'Total Value': inventorySummary?.summary?.total_value || 0,
                'Low Stock Count': inventorySummary?.summary?.low_stock_count || 0,
            }];
            exportToCSV(summaryData, 'inventory_summary');
        }
    };

    return (
        <div>
            <PageHeader
                title="Reports & Analytics"
                icon={<BarChartOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Reports' },
                ]}
                actions={
                    <>
                        <Button icon={<DownloadOutlined />} disabled>Export PDF</Button>
                        <Button type="primary" icon={<DownloadOutlined />} onClick={handleExportCSV}>
                            Export CSV
                        </Button>
                    </>
                }
            />

            <div className="reports-container">
                {/* Summary Cards */}
                <Row gutter={[16, 16]} className="mb-lg">
                    <Col xs={24} sm={12} lg={6}>
                        <Card className="stat-card">
                            <Statistic
                                title="Total Products"
                                value={inventorySummary?.summary?.total_products || 0}
                                prefix={<ShoppingOutlined />}
                                valueStyle={{ color: '#714B67' }}
                            />
                        </Card>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                        <Card className="stat-card">
                            <Statistic
                                title="Inventory Value"
                                value={parseFloat(inventorySummary?.summary?.total_value || 0).toFixed(2)}
                                prefix={<DollarOutlined />}
                                valueStyle={{ color: '#00A09D' }}
                            />
                        </Card>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                        <Card className="stat-card">
                            <Statistic
                                title="Low Stock Items"
                                value={inventorySummary?.summary?.low_stock_count || 0}
                                prefix={<WarningOutlined />}
                                valueStyle={{ color: '#ffc107' }}
                            />
                        </Card>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                        <Card className="stat-card">
                            <Statistic
                                title="Total Suppliers"
                                value={supplierPerformance?.length || 0}
                                prefix={<ShopOutlined />}
                                valueStyle={{ color: '#28a745' }}
                            />
                        </Card>
                    </Col>
                </Row>

                {/* Sales vs Purchase Trends */}
                <Row gutter={[16, 16]} className="mb-lg">
                    <Col xs={24}>
                        <Card title="Sales vs Purchase Trends (Last 30 Days)" className="chart-card">
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart
                                    data={mergeTrends(salesAnalysis?.trends, purchaseAnalysis?.trends)}
                                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="date" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="sales_revenue"
                                        stroke="#28a745"
                                        name="Sales Revenue"
                                        strokeWidth={2}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="purchase_cost"
                                        stroke="#dc3545"
                                        name="Purchase Cost"
                                        strokeWidth={2}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </Card>
                    </Col>
                </Row>

                {/* Top Products and Category Breakdown */}
                <Row gutter={[16, 16]} className="mb-lg">
                    <Col xs={24} lg={12}>
                        <Card title="Top 10 Products by Revenue" className="chart-card">
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart
                                    data={salesAnalysis?.topProducts?.slice(0, 10) || []}
                                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                                    <YAxis />
                                    <Tooltip />
                                    <Bar dataKey="total_revenue" fill="#714B67" />
                                </BarChart>
                            </ResponsiveContainer>
                        </Card>
                    </Col>
                    <Col xs={24} lg={12}>
                        <Card title="Inventory by Category" className="chart-card">
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={inventorySummary?.categories || []}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={renderCustomLabel}
                                        outerRadius={100}
                                        fill="#8884d8"
                                        dataKey="category_value"
                                    >
                                        {inventorySummary?.categories?.map((entry: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </Card>
                    </Col>
                </Row>

                {/* Supplier Performance */}
                <Row gutter={[16, 16]} className="mb-lg">
                    <Col xs={24}>
                        <Card title="Top Suppliers by Purchase Value" className="chart-card">
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart
                                    data={supplierPerformance?.slice(0, 10) || []}
                                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                    layout="vertical"
                                >
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" />
                                    <YAxis dataKey="name" type="category" width={150} />
                                    <Tooltip />
                                    <Bar dataKey="total_purchases" fill="#00A09D" />
                                </BarChart>
                            </ResponsiveContainer>
                        </Card>
                    </Col>
                </Row>

                {/* Low Stock Alerts */}
                <Row gutter={[16, 16]}>
                    <Col xs={24}>
                        <Card
                            title={
                                <Space>
                                    <WarningOutlined style={{ color: '#ffc107' }} />
                                    Low Stock Alerts
                                </Space>
                            }
                            className="chart-card"
                        >
                            <Table
                                columns={lowStockColumns}
                                dataSource={lowStockAlerts}
                                rowKey="id"
                                loading={loading}
                                pagination={{ pageSize: 10 }}
                            />
                        </Card>
                    </Col>
                </Row>
            </div>
        </div>
    );
};

// Helper function to merge sales and purchase trends
const mergeTrends = (salesTrends: any[] = [], purchaseTrends: any[] = []) => {
    const dateMap = new Map();

    salesTrends.forEach((item) => {
        const date = new Date(item.date).toLocaleDateString();
        dateMap.set(date, {
            date,
            sales_revenue: parseFloat(item.revenue || 0),
            purchase_cost: 0,
        });
    });

    purchaseTrends.forEach((item) => {
        const date = new Date(item.date).toLocaleDateString();
        if (dateMap.has(date)) {
            dateMap.get(date).purchase_cost = parseFloat(item.cost || 0);
        } else {
            dateMap.set(date, {
                date,
                sales_revenue: 0,
                purchase_cost: parseFloat(item.cost || 0),
            });
        }
    });

    return Array.from(dateMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

// Custom label for pie chart
const renderCustomLabel = ({ name, percent }: any) => {
    return `${name}: ${(percent * 100).toFixed(0)}%`;
};

export default Reports;
