const express = require('express');
const router = express.Router();
const walletController = require('../controllers/wallet');
const { ethers } = require('ethers');
router.post('/deposit', async (req, res) => {
    try {
        const { amount, account } = req.body;
        console.log(req.body)
        await walletController.deposit(amount, account);
        res.json({ success: true, message: 'Deposit successful' });
    } catch (error) {
        console.error('Deposit error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});
router.post('/submit', async (req, res) => {
    try {
        const { to, amount, account } = req.body;
    

        const parsedAmount = ethers.utils.parseEther(amount.toString());
        const receipt = await walletController.submitTransaction(to, parsedAmount, account);
        res.json({ success: true, message: 'Transaction submitted', receipt });
    } catch (error) {
        console.error('Submit error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});
router.post('/approve', async (req, res) => {
    try {
        const { transactionId, account } = req.body;
       

        const receipt = await walletController.approveTransaction(transactionId, account);
        res.json({ success: true, message: 'Transaction approved', receipt });
    } catch (error) {
        console.error('Approve error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});
router.post('/execute', async (req, res) => {
    try {
        const { transactionId, account } = req.body;
      

        const receipt = await walletController.executeTransaction(transactionId, account);
        res.json({ success: true, message: 'Transaction executed', receipt });
    } catch (error) {
        console.error('Execute error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/release', async (req, res) => {
    try {
        const { account } = req.body;
        

        const receipt = await walletController.releasePayments(account);
        res.json({ success: true, message: 'Payments released to all payees', receipt });
    } catch (error) {
        console.error('Release error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/transactions', async (req, res) => {
    try {
        const transactions = await walletController.getTransactions();
        res.json({ success: true, transactions });
    } catch (error) {
        console.error('Get transactions error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});
router.get('/balance', async (req, res) => {
    try {
        const balance = await walletController.getBalance();
        res.json({ success: true, balance });
    } catch (error) {
        console.error('Get balance error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/transactions/:txId/approvals', async (req, res) => {
    try {
        const { txId } = req.params;
        const approvalInfo = await walletController.getTransactionApprovals(txId);
        res.json(approvalInfo);
    } catch (error) {
        console.error('Get transaction approvals error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});



router.post('/products', async (req, res) => {
    try {
        const { name, price, account } = req.body;

        if (!name || !price) {
            return res.status(400).json({
                success: false,
                message: 'Name and price are required'
            });
        }

        const receipt = await walletController.addProduct(name, price, account);
        res.json({ success: true, message: 'Product added successfully', receipt });
    } catch (error) {
        console.error('Add product error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/products/:productId/buy', async (req, res) => {
    try {
        const { productId } = req.params;
        const { price, account } = req.body;

        if (!price) {
            return res.status(400).json({
                success: false,
                message: 'Price is required'
            });
        }

        const receipt = await walletController.buyProduct(productId, price, account);
        res.json({ success: true, message: 'Product purchased successfully', receipt });
    } catch (error) {
        console.error('Buy product error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/products/buy-multiple', async (req, res) => {
    try {
        const { productIds, totalPrice, account } = req.body;

        if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'productIds array is required and must contain at least one product'
            });
        }

        if (!totalPrice) {
            return res.status(400).json({
                success: false,
                message: 'totalPrice is required'
            });
        }

        const receipt = await walletController.buyMultipleProducts(productIds, totalPrice, account);
        res.json({
            success: true,
            message: `Successfully purchased ${productIds.length} products`,
            receipt
        });
    } catch (error) {
        console.error('Buy multiple products error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/products/:productId/disable', async (req, res) => {
    try {
        const { productId } = req.params;
        const { account } = req.body;

        const receipt = await walletController.disableProduct(productId, account);
        res.json({ success: true, message: 'Product disabled successfully', receipt });
    } catch (error) {
        console.error('Disable product error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/products', async (req, res) => {
    try {
        const products = await walletController.getAllProducts();
        res.json({ success: true, products });
    } catch (error) {
        console.error('Get all products error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get('/products/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const product = await walletController.getProduct(productId);
        res.json({ success: true, product });
    } catch (error) {
        console.error('Get product error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;

