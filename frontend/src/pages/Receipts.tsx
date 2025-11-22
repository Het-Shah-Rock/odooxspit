import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Tag, DatePicker, InputNumber } from 'antd';
import { InboxOutlined, PlusOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import axios from 'axios';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';
import StatusBadge from '../components/StatusBadge';

const { Option } = Select;
const { TextArea } = Input;

interface Receipt {
    id: number;
    receipt_number: string;
    supplier_id: number;
    supplier_name: string;
    source_location_name: string;
    dest_location_name: string;
    state: string;
    scheduled_date: string;
    effective_date: string | null;
    line_count: number;
}

interface ReceiptLine {
    id: number;
    product_id: number;
    product_name: string;
    sku: string;
    quantity_expected: number;
    quantity_received: number;
    uom: string;
}

interface Product {
    id: number;
    name: string;
    sku: string;
    uom: string;
}

interface Supplier {
    id: number;
    name: string;
}

const Receipts: React.FC = () => {
    const [receipts, setReceipts] = useState<Receipt[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
    const [receiptLines, setReceiptLines] = useState<ReceiptLine[]>([]);
    const [form] = Form.useForm();
    const [lineForm] = Form.useForm();

    useEffect(() => {
        fetchReceipts();
        fetchProducts();
        fetchSuppliers();
    }, []);

    const fetchReceipts = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/receipts');
            setReceipts(response.data);
        } catch (error) {
            message.error('Failed to fetch receipts');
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

    const fetchSuppliers = async () => {
        try {
            const response = await axios.get('http://localhost:3000/api/suppliers');
            setSuppliers(response.data);
        } catch (error) {
            console.error('Failed to fetch suppliers');
        }
    };

    const handleAdd = () => {
        form.resetFields();
        setReceiptLines([]);
        setIsModalOpen(true);
    };

    const handleAddLine = () => {
        lineForm.validateFields().then((values) => {
            const product = products.find(p => p.id === values.product_id);
            setReceiptLines([...receiptLines, {
                ...values,
                id: Date.now(),
                product_name: product?.name || '',
                sku: product?.sku || '',
                uom: product?.uom || 'Units',
                quantity_received: 0,
            }]);
            lineForm.resetFields();
        });
    };

    const handleRemoveLine = (id: number) => {
        setReceiptLines(receiptLines.filter(line => line.id !== id));
    };

    const handleSubmit = async (values: any) => {
        try {
            const payload = {
                ...values,
                lines: receiptLines.map(line => ({
                    product_id: line.product_id,
                    quantity_expected: line.quantity_expected,
                    uom: line.uom,
                })),
            };
            await axios.post('http://localhost:3000/api/receipts', payload);
            message.success('Receipt created successfully');
            setIsModalOpen(false);
            fetchReceipts();
        } catch (error) {
            message.error('Failed to create receipt');
        }
    };

    const handleViewDetails = async (receipt: Receipt) => {
        try {
            const response = await axios.get(`http://localhost:3000/api/receipts/${receipt.id}`);
            setSelectedReceipt(response.data);
            setIsDetailModalOpen(true);
        } catch (error) {
            message.error('Failed to fetch receipt details');
        }
    };

    const handleConfirm = async (id: number) => {
        try {
            await axios.post(`http://localhost:3000/api/receipts/${id}/confirm`);
            message.success('Receipt confirmed');
            fetchReceipts();
            setIsDetailModalOpen(false);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Failed to confirm receipt');
        }
    };

    const handleValidate = async (id: number) => {
        try {
            await axios.post(`http://localhost:3000/api/receipts/${id}/validate`, {});
            message.success('Receipt validated and stock updated');
            fetchReceipts();
            setIsDetailModalOpen(false);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Failed to validate receipt');
        }
    };

    const getStateColor = (state: string) => {
        const colors: any = {
            draft: 'default',
            confirmed: 'processing',
            done: 'success',
            cancelled: 'error',
        };
        return colors[state] || 'default';
    };

    const columns = [
        {
            title: 'Receipt #',
            dataIndex: 'receipt_number',
            key: 'receipt_number',
            render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
        },
        {
            title: 'Supplier',
            dataIndex: 'supplier_name',
            key: 'supplier_name',
        },
        {
            title: 'State',
            dataIndex: 'state',
            key: 'state',
            render: (state: string) => (
                <Tag color={getStateColor(state)}>{state.toUpperCase()}</Tag>
            ),
        },
        {
            title: 'Lines',
            dataIndex: 'line_count',
            key: 'line_count',
            render: (count: number) => `${count} products`,
        },
        {
            title: 'Scheduled Date',
            dataIndex: 'scheduled_date',
            key: 'scheduled_date',
            render: (date: string) => new Date(date).toLocaleDateString(),
        },
        {
            title: 'Actions',
            key: 'actions',
            render: (_: any, record: Receipt) => (
                <Button type="link" onClick={() => handleViewDetails(record)}>
                    View Details
                </Button>
            ),
        },
    ];

    const lineColumns = [
        {
            title: 'Product',
            dataIndex: 'product_name',
            key: 'product_name',
        },
        {
            title: 'SKU',
            dataIndex: 'sku',
            key: 'sku',
        },
        {
            title: 'Expected',
            dataIndex: 'quantity_expected',
            key: 'quantity_expected',
        },
        {
            title: 'UoM',
            dataIndex: 'uom',
            key: 'uom',
        },
        {
            title: 'Action',
            key: 'action',
            render: (_: any, record: any) => (
                <Button size="small" danger onClick={() => handleRemoveLine(record.id)}>
                    Remove
                </Button>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Receipts (Incoming Goods)"
                icon={<InboxOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Warehouse', path: '#' },
                    { title: 'Receipts' },
                ]}
                actions={
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                        Create Receipt
                    </Button>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <span style={{ color: '#666', fontSize: 14 }}>
                            {receipts.length} receipts
                        </span>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={receipts}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} items`,
                    }}
                />
            </div>

            {/* Create Receipt Modal */}
            <Modal
                title="Create Receipt"
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                width={800}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        label="Supplier"
                        name="supplier_id"
                        rules={[{ required: true, message: 'Please select supplier' }]}
                    >
                        <Select placeholder="Select supplier">
                            {suppliers.map((supplier) => (
                                <Option key={supplier.id} value={supplier.id}>
                                    {supplier.name}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item label="Scheduled Date" name="scheduled_date">
                        <DatePicker style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item label="Notes" name="notes">
                        <TextArea rows={3} placeholder="Optional notes" />
                    </Form.Item>

                    <div style={{ marginBottom: 16 }}>
                        <h4>Products</h4>
                        <Form form={lineForm} layout="inline">
                            <Form.Item name="product_id" style={{ width: 300 }}>
                                <Select placeholder="Select product">
                                    {products.map((product) => (
                                        <Option key={product.id} value={product.id}>
                                            {product.name} ({product.sku})
                                        </Option>
                                    ))}
                                </Select>
                            </Form.Item>
                            <Form.Item name="quantity_expected">
                                <InputNumber placeholder="Quantity" min={1} />
                            </Form.Item>
                            <Button type="dashed" onClick={handleAddLine}>
                                Add Product
                            </Button>
                        </Form>

                        <Table
                            columns={lineColumns}
                            dataSource={receiptLines}
                            rowKey="id"
                            pagination={false}
                            size="small"
                            style={{ marginTop: 16 }}
                        />
                    </div>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block disabled={receiptLines.length === 0}>
                            Create Receipt
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Receipt Details Modal */}
            <Modal
                title={`Receipt ${selectedReceipt?.receipt_number}`}
                open={isDetailModalOpen}
                onCancel={() => setIsDetailModalOpen(false)}
                footer={null}
                width={800}
            >
                {selectedReceipt && (
                    <div>
                        <div style={{ marginBottom: 16 }}>
                            <p><strong>Supplier:</strong> {selectedReceipt.supplier_name}</p>
                            <p><strong>State:</strong> <Tag color={getStateColor(selectedReceipt.state)}>{selectedReceipt.state.toUpperCase()}</Tag></p>
                            <p><strong>Scheduled:</strong> {new Date(selectedReceipt.scheduled_date).toLocaleString()}</p>
                        </div>

                        <Table
                            columns={[
                                { title: 'Product', dataIndex: 'product_name', key: 'product_name' },
                                { title: 'SKU', dataIndex: 'sku', key: 'sku' },
                                { title: 'Expected', dataIndex: 'quantity_expected', key: 'quantity_expected' },
                                { title: 'Received', dataIndex: 'quantity_received', key: 'quantity_received' },
                                { title: 'UoM', dataIndex: 'uom', key: 'uom' },
                            ]}
                            dataSource={selectedReceipt.lines}
                            rowKey="id"
                            pagination={false}
                        />

                        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                            {selectedReceipt.state === 'draft' && (
                                <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    onClick={() => handleConfirm(selectedReceipt.id)}
                                >
                                    Confirm
                                </Button>
                            )}
                            {selectedReceipt.state === 'confirmed' && (
                                <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    onClick={() => handleValidate(selectedReceipt.id)}
                                >
                                    Validate & Receive
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default Receipts;
