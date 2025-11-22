import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Tag, DatePicker, InputNumber } from 'antd';
import { SwapOutlined, PlusOutlined, CheckOutlined } from '@ant-design/icons';
import axios from 'axios';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';

const { Option } = Select;
const { TextArea } = Input;

interface Transfer {
    id: number;
    transfer_number: string;
    source_location_name: string;
    dest_location_name: string;
    state: string;
    scheduled_date: string;
    effective_date: string | null;
    line_count: number;
}

interface Location {
    id: number;
    name: string;
    type: string;
}

interface Product {
    id: number;
    name: string;
    sku: string;
    uom: string;
}

const Transfers: React.FC = () => {
    const [transfers, setTransfers] = useState<Transfer[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedTransfer, setSelectedTransfer] = useState<any>(null);
    const [transferLines, setTransferLines] = useState<any[]>([]);
    const [form] = Form.useForm();
    const [lineForm] = Form.useForm();

    useEffect(() => {
        fetchTransfers();
        fetchLocations();
        fetchProducts();
    }, []);

    const fetchTransfers = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/transfers');
            setTransfers(response.data);
        } catch (error) {
            message.error('Failed to fetch transfers');
        } finally {
            setLoading(false);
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

    const fetchProducts = async () => {
        try {
            const response = await axios.get('http://localhost:3000/api/products');
            setProducts(response.data);
        } catch (error) {
            console.error('Failed to fetch products');
        }
    };

    const handleAdd = () => {
        form.resetFields();
        setTransferLines([]);
        setIsModalOpen(true);
    };

    const handleAddLine = () => {
        lineForm.validateFields().then((values) => {
            const product = products.find(p => p.id === values.product_id);
            setTransferLines([...transferLines, {
                ...values,
                id: Date.now(),
                product_name: product?.name || '',
                sku: product?.sku || '',
                uom: product?.uom || 'Units',
            }]);
            lineForm.resetFields();
        });
    };

    const handleRemoveLine = (id: number) => {
        setTransferLines(transferLines.filter(line => line.id !== id));
    };

    const handleSubmit = async (values: any) => {
        if (values.source_location_id === values.dest_location_id) {
            message.error('Source and destination locations cannot be the same');
            return;
        }

        try {
            const payload = {
                ...values,
                lines: transferLines.map(line => ({
                    product_id: line.product_id,
                    quantity: line.quantity,
                    uom: line.uom,
                })),
            };
            await axios.post('http://localhost:3000/api/transfers', payload);
            message.success('Transfer created successfully');
            setIsModalOpen(false);
            fetchTransfers();
        } catch (error) {
            message.error('Failed to create transfer');
        }
    };

    const handleViewDetails = async (transfer: Transfer) => {
        try {
            const response = await axios.get(`http://localhost:3000/api/transfers/${transfer.id}`);
            setSelectedTransfer(response.data);
            setIsDetailModalOpen(true);
        } catch (error) {
            message.error('Failed to fetch transfer details');
        }
    };

    const handleConfirm = async (id: number) => {
        try {
            await axios.post(`http://localhost:3000/api/transfers/${id}/confirm`);
            message.success('Transfer confirmed');
            fetchTransfers();
            setIsDetailModalOpen(false);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Failed to confirm transfer');
        }
    };

    const handleValidate = async (id: number) => {
        try {
            await axios.post(`http://localhost:3000/api/transfers/${id}/validate`);
            message.success('Transfer validated and stock moved');
            fetchTransfers();
            setIsDetailModalOpen(false);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Failed to validate transfer');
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
            title: 'Transfer #',
            dataIndex: 'transfer_number',
            key: 'transfer_number',
            render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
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
            title: 'Actions',
            key: 'actions',
            render: (_: any, record: Transfer) => (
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
            title: 'Quantity',
            dataIndex: 'quantity',
            key: 'quantity',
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
                title="Internal Transfers"
                icon={<SwapOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Warehouse', path: '#' },
                    { title: 'Transfers' },
                ]}
                actions={
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                        Create Transfer
                    </Button>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <span style={{ color: '#666', fontSize: 14 }}>
                            {transfers.length} transfers
                        </span>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={transfers}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} items`,
                    }}
                />
            </div>

            {/* Create Transfer Modal */}
            <Modal
                title="Create Internal Transfer"
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                width={800}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        label="Source Location"
                        name="source_location_id"
                        rules={[{ required: true, message: 'Please select source location' }]}
                    >
                        <Select placeholder="From location">
                            {locations.map((location) => (
                                <Option key={location.id} value={location.id}>
                                    {location.name} ({location.type})
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        label="Destination Location"
                        name="dest_location_id"
                        rules={[{ required: true, message: 'Please select destination location' }]}
                    >
                        <Select placeholder="To location">
                            {locations.map((location) => (
                                <Option key={location.id} value={location.id}>
                                    {location.name} ({location.type})
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item label="Scheduled Date" name="scheduled_date">
                        <DatePicker style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item label="Notes" name="notes">
                        <TextArea rows={2} placeholder="Optional notes" />
                    </Form.Item>

                    <div style={{ marginBottom: 16 }}>
                        <h4>Products to Transfer</h4>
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
                            <Form.Item name="quantity">
                                <InputNumber placeholder="Quantity" min={1} />
                            </Form.Item>
                            <Button type="dashed" onClick={handleAddLine}>
                                Add Product
                            </Button>
                        </Form>

                        <Table
                            columns={lineColumns}
                            dataSource={transferLines}
                            rowKey="id"
                            pagination={false}
                            size="small"
                            style={{ marginTop: 16 }}
                        />
                    </div>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block disabled={transferLines.length === 0}>
                            Create Transfer
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Transfer Details Modal */}
            <Modal
                title={`Transfer ${selectedTransfer?.transfer_number}`}
                open={isDetailModalOpen}
                onCancel={() => setIsDetailModalOpen(false)}
                footer={null}
                width={800}
            >
                {selectedTransfer && (
                    <div>
                        <div style={{ marginBottom: 16 }}>
                            <p><strong>From:</strong> {selectedTransfer.source_location_name}</p>
                            <p><strong>To:</strong> {selectedTransfer.dest_location_name}</p>
                            <p><strong>State:</strong> <Tag color={getStateColor(selectedTransfer.state)}>{selectedTransfer.state.toUpperCase()}</Tag></p>
                        </div>

                        <Table
                            columns={[
                                { title: 'Product', dataIndex: 'product_name', key: 'product_name' },
                                { title: 'SKU', dataIndex: 'sku', key: 'sku' },
                                { title: 'Quantity', dataIndex: 'quantity', key: 'quantity' },
                                { title: 'UoM', dataIndex: 'uom', key: 'uom' },
                            ]}
                            dataSource={selectedTransfer.lines}
                            rowKey="id"
                            pagination={false}
                        />

                        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                            {selectedTransfer.state === 'draft' && (
                                <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    onClick={() => handleConfirm(selectedTransfer.id)}
                                >
                                    Confirm
                                </Button>
                            )}
                            {selectedTransfer.state === 'confirmed' && (
                                <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    onClick={() => handleValidate(selectedTransfer.id)}
                                >
                                    Validate & Move Stock
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default Transfers;
