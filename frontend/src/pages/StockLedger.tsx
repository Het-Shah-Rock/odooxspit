import React, { useEffect, useState } from 'react';
import { Table, Select, DatePicker, Button, message, Tag } from 'antd';
import { HistoryOutlined, DownloadOutlined } from '@ant-design/icons';
import axios from 'axios';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';
import type { RangePickerProps } from 'antd/es/date-picker';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface StockMove {
    id: number;
    product_id: number;
    product_name: string;
    sku: string;
    source_location_name: string;
    dest_location_name: string;
    quantity: number;
    uom: string;
    state: string;
    reference: string;
    reference_type: string;
    date_done: string | null;
    created_at: string;
}

interface Product {
    id: number;
    name: string;
    sku: string;
}

interface Location {
    id: number;
    name: string;
}

const StockLedger: React.FC = () => {
    const [moves, setMoves] = useState<StockMove[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState<any>({});

    useEffect(() => {
        fetchMoves();
        fetchProducts();
        fetchLocations();
    }, []);

    const fetchMoves = async (params: any = {}) => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/stock-moves', { params });
            setMoves(response.data);
        } catch (error) {
            message.error('Failed to fetch stock moves');
        } finally {
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await axios.get('http://localhost:3000/api/products');
            setProducts(response.data);
        } catch (error) {
            console.error('Failed to fetch products');
        }
    };

    const fetchLocations = async () => {
        try {
            const response = await axios.get('http://localhost:3000/api/locations');
            setLocations(response.data);
        } catch (error) {
            console.error('Failed to fetch locations');
        }
    };

    const handleFilterChange = (key: string, value: any) => {
        const newFilters = { ...filters, [key]: value };
        setFilters(newFilters);
        fetchMoves(newFilters);
    };

    const handleExportCSV = () => {
        const headers = ['Date', 'Product', 'SKU', 'From', 'To', 'Quantity', 'UoM', 'Reference', 'Type', 'State'];
        const rows = moves.map(move => [
            move.date_done || move.created_at,
            move.product_name,
            move.sku,
            move.source_location_name,
            move.dest_location_name,
            move.quantity,
            move.uom,
            move.reference,
            move.reference_type,
            move.state,
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `stock-ledger-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    };

    const getStateColor = (state: string) => {
        const colors: any = {
            draft: 'default',
            waiting: 'warning',
            confirmed: 'processing',
            done: 'success',
            cancelled: 'error',
        };
        return colors[state] || 'default';
    };

    const getTypeColor = (type: string) => {
        const colors: any = {
            receipt: 'blue',
            delivery: 'orange',
            transfer: 'purple',
            adjustment: 'cyan',
        };
        return colors[type] || 'default';
    };

    const columns = [
        {
            title: 'Date',
            dataIndex: 'date_done',
            key: 'date_done',
            render: (date: string | null, record: StockMove) => {
                const displayDate = date || record.created_at;
                return new Date(displayDate).toLocaleString();
            },
        },
        {
            title: 'Product',
            dataIndex: 'product_name',
            key: 'product_name',
            render: (text: string, record: StockMove) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{text}</div>
                    <div style={{ fontSize: 12, color: '#999' }}>{record.sku}</div>
                </div>
            ),
        },
        {
            title: 'From',
            dataIndex: 'source_location_name',
            key: 'source_location_name',
        },
        {
            title: 'To',
            dataIndex: 'dest_location_name',
            key: 'dest_location_name',
        },
        {
            title: 'Quantity',
            dataIndex: 'quantity',
            key: 'quantity',
            render: (qty: number, record: StockMove) => (
                <span style={{ fontWeight: 600 }}>
                    {qty} {record.uom}
                </span>
            ),
        },
        {
            title: 'Reference',
            dataIndex: 'reference',
            key: 'reference',
            render: (ref: string, record: StockMove) => (
                <div>
                    <div>{ref}</div>
                    <Tag color={getTypeColor(record.reference_type)} size="small">
                        {record.reference_type}
                    </Tag>
                </div>
            ),
        },
        {
            title: 'State',
            dataIndex: 'state',
            key: 'state',
            render: (state: string) => (
                <Tag color={getStateColor(state)}>{state.toUpperCase()}</Tag>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Stock Ledger"
                icon={<HistoryOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Warehouse', path: '#' },
                    { title: 'Stock Ledger' },
                ]}
                actions={
                    <Button icon={<DownloadOutlined />} onClick={handleExportCSV}>
                        Export CSV
                    </Button>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <Select
                                placeholder="Filter by product"
                                style={{ width: 200 }}
                                allowClear
                                onChange={(value) => handleFilterChange('product_id', value)}
                            >
                                {products.map((product) => (
                                    <Option key={product.id} value={product.id}>
                                        {product.name}
                                    </Option>
                                ))}
                            </Select>

                            <Select
                                placeholder="Filter by location"
                                style={{ width: 200 }}
                                allowClear
                                onChange={(value) => handleFilterChange('location_id', value)}
                            >
                                {locations.map((location) => (
                                    <Option key={location.id} value={location.id}>
                                        {location.name}
                                    </Option>
                                ))}
                            </Select>

                            <Select
                                placeholder="Filter by state"
                                style={{ width: 150 }}
                                allowClear
                                onChange={(value) => handleFilterChange('state', value)}
                            >
                                <Option value="draft">Draft</Option>
                                <Option value="confirmed">Confirmed</Option>
                                <Option value="done">Done</Option>
                                <Option value="cancelled">Cancelled</Option>
                            </Select>

                            <span style={{ color: '#666', fontSize: 14, marginLeft: 12 }}>
                                {moves.length} movements
                            </span>
                        </div>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={moves}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        pageSize: 20,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} movements`,
                    }}
                />
            </div>
        </div>
    );
};

export default StockLedger;
