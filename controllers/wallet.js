require('dotenv').config({path:require('find-config')('.env')})
const {ethers} = require('ethers');
const contract = require('../artifacts/contracts/Wallet.sol/MultiSignPaymentWallet.json');
const {createTransaction,depositContract, getContract} = require('../utils/contractHelper');
const {getWallet} = require('../utils/accountManager');
const {WALLET_CONTRACT} = process.env;

async function sendTransaction(method,params,account) {
    return await createTransaction(WALLET_CONTRACT, contract.abi, method, params, account);
}

async function submitTransaction(to, amount, account){
    const receipt = await sendTransaction('submit',[to,amount],account);
    return receipt;
}

async function approveTransaction(txid, account){
    const receipt = await sendTransaction('approveTransaction',[txid],account);
    return receipt;
}

async function executeTransaction(txid, account){
    const receipt = await sendTransaction('executeTransaction',[txid],account);
    return receipt;
}

async function deposit(amount, account) {
    return await depositContract(WALLET_CONTRACT, contract.abi, amount, account);
}

async function releasePayments(account){
    const receipt = await sendTransaction('releasePayment',[],account);
    return receipt;
}

async function getBalance(){
    const walletContract = getContract(WALLET_CONTRACT, contract.abi);
    const balance = await walletContract.getBalance();
    return balance;
}

async function getTransactions(){
    const walletContract = getContract(WALLET_CONTRACT, contract.abi);
    const transactions = await walletContract.getTransactions();
   console.log( transactions);
   return transactions.map(formatTransaction);
}

async function getTransactionApprovals(txId){
    const walletContract = getContract(WALLET_CONTRACT, contract.abi);
    const result = await walletContract.getTransactionApprovals(txId);

    const approvals = [];
    for(let i = 0; i < result.approversList.length; i++){
        const timestamp = ethers.BigNumber.from(result.timestamps[i]).toNumber();
        const date = new Date(timestamp * 1000);
        approvals.push({
            approver: result.approversList[i],
            timestamp: timestamp.toString(),
            date: date.toLocaleString('en-US', {
                month: '2-digit',
                day: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            })
        });
    }

    return {
        txId: txId.toString(),
        totalApprovals: ethers.BigNumber.from(result.totalApprovals).toNumber(),
        approvals: approvals
    };
}

function formatTransaction(info){
    return {
        id: ethers.BigNumber.from(info.id).toNumber(),
        to: info.to,
        amount: ethers.BigNumber.from(info.amount).toString(),
        approvalCount: ethers.BigNumber.from(info.approvalCount).toString(),
        executed: info.executed
    };
}


async function addProduct(name, price, account) {
    const priceInWei = ethers.utils.parseEther(price.toString());
    const receipt = await sendTransaction('addProduct', [name, priceInWei], account);
    return receipt;
}

async function buyProduct(productId, price, account) {

    const priceInWei = ethers.utils.parseEther(price.toString());

    const wallet = getWallet(account);

    const walletContract = new ethers.Contract(WALLET_CONTRACT, contract.abi, wallet);

    const tx = await walletContract.buyProduct(productId, {
        value: priceInWei
    });

    const receipt = await tx.wait();
    return receipt;
}

async function buyMultipleProducts(productIds, totalPrice, account) {
    const priceInWei = ethers.utils.parseEther(totalPrice.toString());

    const wallet = getWallet(account);

    const walletContract = new ethers.Contract(WALLET_CONTRACT, contract.abi, wallet);

    const tx = await walletContract.buyMultipleProducts(productIds, {
        value: priceInWei
    });

    const receipt = await tx.wait();
    return receipt;
}

async function disableProduct(productId, account) {
    const receipt = await sendTransaction('disableProduct', [productId], account);
    return receipt;
}

async function getAllProducts() {
    const walletContract = getContract(WALLET_CONTRACT, contract.abi);
    const products = await walletContract.getAllProducts();
    return products.map(formatProduct);
}

async function getProduct(productId) {
    const walletContract = getContract(WALLET_CONTRACT, contract.abi);
    const product = await walletContract.products(productId);
    return formatProduct(product);
}

function formatProduct(product) {
    return {
        id: ethers.BigNumber.from(product.id).toNumber(),
        name: product.name,
        price: ethers.utils.formatEther(product.price), 
        priceInWei: ethers.BigNumber.from(product.price).toString(),
        seller: product.seller,
        active: product.active
    };
}

module.exports = {
deposit,
submitTransaction,
approveTransaction,
executeTransaction,
releasePayments,
getBalance,
getTransactions,
getTransactionApprovals,
addProduct,
buyProduct,
buyMultipleProducts,
disableProduct,
getAllProducts,
getProduct
}