const { ethers } = require("ethers");
const{provider, getWallet, getPublicKey} = require("./accountManager");

async function createTransaction(contractAddress, abi, method, params, account, privateKey) {
const ethersInterface = new ethers.utils.Interface(abi);
const data = ethersInterface.encodeFunctionData(method, params);
const wallet = getWallet(account);
const plublicKey = getPublicKey(account);
const nonce = await provider.getTransactionCount(plublicKey, 'latest');
const gasPrice = await provider.getGasPrice();
const network = await provider.getNetwork();
const tx = {
    from: plublicKey,
    to: contractAddress,
    nonce: nonce,
    gasPrice,
    chainId: network.chainId,
    data: ethersInterface.encodeFunctionData(method, params)
}

console.log(tx);
tx.gasLimit = await provider.estimateGas(tx)
const signedTx = await wallet.signTransaction(tx);
const receipt = await provider.sendTransaction(signedTx);
await receipt.wait();
console.log(`TX ${method}  sent:`,receipt.hash);
return receipt;
}


async function depositContract(contractAddress, abi, amount, account){
    const wallet = getWallet(account);
    const contract = new ethers.Contract(contractAddress, abi, wallet);
    const tx = await contract.deposit({value: ethers.utils.parseEther(amount)});
    console.log("Deposit Done:", tx.hash);
    return tx;
}

function getContract(contractAddress, abi){
    return new ethers.Contract(contractAddress, abi, provider);
}

module.exports = {createTransaction, depositContract, getContract};