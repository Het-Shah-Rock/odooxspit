import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Popconfirm, message, Tag, DatePicker } from 'antd';
import { PlusOutlined, DeleteOutlined, SwapOutlined, FilterOutlined, DownloadOutlined } from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { getTransactions, createTransaction, deleteTransaction, reset } from '../features/transactions/transactionSlice';
import { getProducts } from '../features/products/productSlice';
import type { RootState, AppDispatch } from '../app/store';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';
import StatusBadge from '../components/StatusBadge';

const { Option } = Select;

const Transactions: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const { transactions, isLoading } = useSelector((state: RootState) => state.transactions);
    const { products } = useSelector((state: RootState) => state.products);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [form] = Form.useForm();
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [searchText, setSearchText] = useState('');

    useEffect(() => {
        dispatch(getTransactions());
        dispatch(getProducts());
        return () => {
            dispatch(reset());
        };
    }, [dispatch]);

    const handleAdd = () => {
        form.resetFields();
        setIsModalOpen(true);
    };

    const handleDelete = async (id: number) => {
        try {
            await dispatch(deleteTransaction(id)).unwrap();
            message.success('Transaction deleted and stock updated');
            dispatch(getTransactions());
            dispatch(getProducts());
        } catch (error: any) {
            message.error(error || 'Failed to delete transaction');
        }
    };

    const handleOk = async () => {
        try {
            const values = await form.validateFields();
            await dispatch(createTransaction(values)).unwrap();
            message.success('Transaction created successfully');
            setIsModalOpen(false);
            form.resetFields();
            dispatch(getTransactions());
            dispatch(getProducts());
        } catch (error: any) {
            message.error(error || 'Failed to create transaction');
        }
    };

    const handleCancel = () => {
        setIsModalOpen(false);
        form.resetFields();
    };

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'purchase': return 'blue';
            case 'sale': return 'green';
            case 'adjustment': return 'orange';
            default: return 'default';
        }
    };

    const getTypeStatus = (type: string) => {
        switch (type) {
            case 'purchase': return { status: 'info' as const, text: 'Purchase' };
            case 'sale': return { status: 'success' as const, text: 'Sale' };
            case 'adjustment': return { status: 'warning' as const, text: 'Adjustment' };
            default: return { status: 'default' as const, text: type };
        }
    };

    // Filter transactions
    const filteredTransactions = transactions.filter(transaction => {
        const matchesType = typeFilter === 'all' || transaction.type === typeFilter;
        const matchesSearch = transaction.product_name?.toLowerCase().includes(searchText.toLowerCase());
        return matchesType && matchesSearch;
    });

    const columns = [
        {
            title: 'Date',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (text: string) => new Date(text).toLocaleDateString(),
            sorter: (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
        },
        {
            title: 'Product',
            dataIndex: 'product_name',
            key: 'product_name',
        },
        {
            title: 'Type',
            dataIndex: 'type',
            key: 'type',
            render: (type: string) => {
                const { status, text } = getTypeStatus(type);
                return <StatusBadge status={status} text={text} />;
            },
        },
        {
            title: 'Quantity',
            dataIndex: 'quantity',
            key: 'quantity',
            render: (qty: number, record: any) => (
                <span style={{
                    color: record.type === 'sale' ? '#dc3545' : '#28a745',
                    fontWeight: 600
                }}>
                    {record.type === 'sale' ? '-' : '+'}{qty}
                </span>
            ),
        },
        {
            title: 'Unit Price',
            dataIndex: 'unit_price',
            key: 'unit_price',
            render: (price: number) => price ? `$${parseFloat(price.toString()).toFixed(2)}` : '-',
        },
        {
            title: 'Total Amount',
            dataIndex: 'total_amount',
            key: 'total_amount',
            render: (amount: number) => amount ? `$${parseFloat(amount.toString()).toFixed(2)}` : '-',
        },
        {
            title: 'Notes',
            dataIndex: 'notes',
            key: 'notes',
            render: (text: string) => text || <span style={{ color: '#999' }}>-</span>,
        },
        {
            title: 'Actions',
            key: 'action',
            render: (_: any, record: any) => (
                <Popconfirm
                    title="Delete transaction"
                    description="This will revert the stock quantity. Are you sure?"
                    onConfirm={() => handleDelete(record.id)}
                    okText="Yes"
                    cancelText="No"
                >
                    <Button type="link" danger icon={<DeleteOutlined />}>
                        Delete
                    </Button>
                </Popconfirm>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Inventory Transactions"
                icon={<SwapOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Transactions' },
                ]}
                actions={
                    <>
                        <Button icon={<DownloadOutlined />}>Export</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                            New Transaction
                        </Button>
                    </>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <>
                            <Input.Search
                                placeholder="Search by product..."
                                style={{ width: 250 }}
                                onChange={(e) => setSearchText(e.target.value)}
                                allowClear
                            />
                            <Select
                                value={typeFilter}
                                onChange={setTypeFilter}
                                style={{ width: 150 }}
                                suffixIcon={<FilterOutlined />}
                            >
                                <Option value="all">All Types</Option>
                                <Option value="purchase">Purchase</Option>
                                <Option value="sale">Sale</Option>
                                <Option value="adjustment">Adjustment</Option>
                            </Select>
                        </>
                    }
                    rightActions={
                        <span style={{ color: '#666', fontSize: 14 }}>
                            {filteredTransactions.length} transactions
                        </span>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={filteredTransactions}
                    rowKey="id"
                    loading={isLoading}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} items`
                    }}
                />
            </div>

            <Modal
                title="Create New Transaction"
                open={isModalOpen}
                onOk={handleOk}
                onCancel={handleCancel}
                width={600}
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="product_id"
                        label="Product"
                        rules={[{ required: true, message: 'Please select a product!' }]}
                    >
                        <Select placeholder="Select a product" showSearch optionFilterProp="children">
                            {products.map(product => (
                                <Option key={product.id} value={product.id}>
                                    {product.name} (Stock: {product.quantity})
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="type"
                        label="Transaction Type"
                        rules={[{ required: true, message: 'Please select a type!' }]}
                    >
                        <Select placeholder="Select type">
                            <Option value="purchase">Purchase (Add Stock)</Option>
                            <Option value="sale">Sale (Remove Stock)</Option>
                            <Option value="adjustment">Adjustment</Option>
                        </Select>
                    </Form.Item>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <Form.Item
                            name="quantity"
                            label="Quantity"
                            rules={[{ required: true, message: 'Please input quantity!' }]}
                        >
                            <Input type="number" min={1} placeholder="0" />
                        </Form.Item>

                        <Form.Item
                            name="unit_price"
                            label="Unit Price"
                        >
                            <Input type="number" min={0} step={0.01} placeholder="0.00" prefix="$" />
                        </Form.Item>
                    </div>

                    <Form.Item name="notes" label="Notes">
                        <Input.TextArea rows={3} placeholder="Optional notes..." />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Transactions;
